'use strict';

const migration001 = require('./migrations/001-legacy-status');
const migration002 = require('./migrations/002-users-v2');
const migration003 = require('./migrations/003-single-owner');
const migration004 = require('./migrations/004-schema-integrity');
const migration005 = require('./migrations/005-plans-view');
const migration006 = require('./migrations/006-subscriptions-v2');
const migration007 = require('./migrations/007-client-codes');
const migration008 = require('./migrations/008-seed-packages');
const { TABLE_STATEMENTS, INDEX_STATEMENTS } = require('./schema/tables');

function runOpenPhase(db) {
  // Position 1: Legacy Status Normalization
  migration001.up(db);

  // Position 2: users_v2 Table Role Standardization
  migration002.up(db);

  // Position 3: Single-Owner Rule Enforcement
  migration003.up(db);

  // Position 4: ensureSchemaIntegrity Column Migration
  migration004.up(db);

  // Ensure settings table supports dynamic Telegram settings with clean defaults
  try {
    db.prepare(`
      CREATE TABLE IF NOT EXISTS settings (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL DEFAULT ''
      )
    `).run();

    const seedTgSetting = db.prepare(`INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`);
    seedTgSetting.run('telegram_bot_token', '');
    seedTgSetting.run('telegram_chat_id', '');
    seedTgSetting.run('telegram_backup_enabled', '0');
    seedTgSetting.run('telegram_last_sent_date', '');
    seedTgSetting.run('telegram_verified', '0');
  } catch (e) {}

  // Position 5: VIEW plans Compatibility View
  migration005.up(db);

  // Position 6: subscriptions_v2 Rebuild Migration
  migration006.up(db);

  // Transactions table DDL
  try {
    db.prepare(`
      CREATE TABLE IF NOT EXISTS transactions (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id   INTEGER REFERENCES clients(id) ON DELETE CASCADE,
        type        TEXT    NOT NULL,
        amount      REAL    NOT NULL,
        category    TEXT,
        date        TEXT,
        notes       TEXT,
        created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();
  } catch (e) {}

  // Checkins table DDL
  try {
    db.prepare(`
      CREATE TABLE IF NOT EXISTS checkins (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id    INTEGER REFERENCES clients(id) ON DELETE CASCADE,
        checkin_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        notes        TEXT,
        created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_checkins_client ON checkins(client_id)`).run();
  } catch (e) {}

  return { ok: true };
}

function runInitPhase(target) {
  // Position 7: DDL and Initial Settings Seeding in initSchema
  for (const sql of TABLE_STATEMENTS) {
    target.exec(sql);
  }
  for (const sql of INDEX_STATEMENTS) {
    target.exec(sql);
  }

  // Seed WhatsApp template keys with empty strings if not present
  const waKeys = ['wa_template_birthday', 'wa_template_expiring', 'wa_template_expired', 'wa_template_welcome'];
  const seedSetting = target.prepare(`INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`);
  for (const key of waKeys) seedSetting.run(key, '');

  // Seed dynamic Telegram backup settings with clean defaults (no hardcoded credentials)
  const tgKeys = [
    { key: 'telegram_bot_token', default: '' },
    { key: 'telegram_chat_id', default: '' },
    { key: 'telegram_backup_enabled', default: '0' },
    { key: 'telegram_last_sent_date', default: '' },
    { key: 'telegram_verified', default: '0' }
  ];
  for (const tg of tgKeys) seedSetting.run(tg.key, tg.default);

  // Clean up any legacy licensing/activation keys from settings table
  try {
    target.prepare(`
      DELETE FROM settings 
      WHERE key IN ('license_key', 'activation_status', 'machine_id', 'machine_guid', 'trial_expires_at', 'trial_start', 'is_activated', 'activation_date')
    `).run();
  } catch (e) {
    // Table or keys might not exist
  }

  try {
    target.prepare("ALTER TABLE packages ADD COLUMN description TEXT").run();
  } catch (e) {
    // Column might already exist, ignore
  }

  try {
    target.prepare("ALTER TABLE clients ADD COLUMN client_code TEXT").run();
    target.prepare("ALTER TABLE clients ADD COLUMN emergency_contact TEXT").run();
    target.prepare("ALTER TABLE clients ADD COLUMN national_id TEXT").run();
    target.prepare("ALTER TABLE clients ADD COLUMN gender TEXT").run();
    target.prepare("ALTER TABLE clients ADD COLUMN notes TEXT").run();
  } catch (e) {
    // Columns might already exist, ignore
  }

  // Migration: additional client fields for new form
  const clientMigrations = [
    "ALTER TABLE clients ADD COLUMN area TEXT",
    "ALTER TABLE clients ADD COLUMN other_sports TEXT",
    "ALTER TABLE clients ADD COLUMN injuries TEXT",
    "ALTER TABLE clients ADD COLUMN medical_details TEXT",
    "ALTER TABLE clients ADD COLUMN profile_photo TEXT",
  ];
  for (const sql of clientMigrations) {
    try { target.prepare(sql).run(); } catch (e) { /* already exists */ }
  }

  try {
    target.prepare("ALTER TABLE expenses ADD COLUMN category TEXT").run();
  } catch (e) {
    // Column might already exist, ignore
  }

  // Migration: per-user security PIN for password recovery
  try {
    target.prepare('ALTER TABLE users ADD COLUMN security_pin TEXT').run();
  } catch (e) {
    // Column might already exist
  }
  try {
    target.prepare(`
      UPDATE users
      SET security_pin = master_pin
      WHERE security_pin IS NULL AND master_pin IS NOT NULL
    `).run();
  } catch (e) {
    // Ignore migration errors
  }

  // Migration: dual-mode freeze fields on subscriptions
  const freezeMigrations = [
    'ALTER TABLE subscriptions ADD COLUMN freeze_reason TEXT',
    "ALTER TABLE subscriptions ADD COLUMN freeze_mode TEXT",
    'ALTER TABLE subscriptions ADD COLUMN freeze_end_date TEXT',
  ];
  for (const sql of freezeMigrations) {
    try { target.prepare(sql).run(); } catch (e) { /* already exists */ }
  }

  // Migration: Debt tracking & settlement
  const addColumnIfNotExists = (table, columnDef) => {
    try {
      target.prepare(`ALTER TABLE ${table} ADD COLUMN ${columnDef}`).run();
    } catch (error) {
      if (!error.message.includes("duplicate column name")) {
        console.error(`Migration error on ${table}:`, error.message);
      }
    }
  };

  addColumnIfNotExists("clients", "remaining_debt REAL DEFAULT 0");
  addColumnIfNotExists("clients", "birth_date TEXT");
  addColumnIfNotExists("clients", "created_at DATETIME");
  addColumnIfNotExists("subscriptions", "plan_id INTEGER");
  addColumnIfNotExists("subscriptions", "price REAL DEFAULT 0");
  addColumnIfNotExists("subscriptions", "paid_amount REAL DEFAULT 0");
  addColumnIfNotExists("subscriptions", "remaining_amount REAL DEFAULT 0");
  addColumnIfNotExists("subscriptions", "duration_days INTEGER DEFAULT 30");
  addColumnIfNotExists("subscriptions", "is_deferred INTEGER DEFAULT 0");
  addColumnIfNotExists("clients", "is_pending_activation INTEGER DEFAULT 0");
  addColumnIfNotExists("clients", "start_date TEXT");
  addColumnIfNotExists("clients", "end_date TEXT");
  addColumnIfNotExists("clients", "status TEXT DEFAULT 'active'");

  // Position 10: VIEW plans
  migration005.up(target);

  // Position 11: subscriptions_v2
  migration006.up(target);

  // Checkins table for gym attendance & deferred activation
  try {
    target.prepare(`
      CREATE TABLE IF NOT EXISTS checkins (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id    INTEGER REFERENCES clients(id) ON DELETE CASCADE,
        checkin_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        notes        TEXT,
        created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();
    target.prepare(`CREATE INDEX IF NOT EXISTS idx_checkins_client ON checkins(client_id)`).run();
  } catch (e) {}

  // Position 8: Default Package Seeding
  migration008.up(target);

  // Position 12: ensureSchemaIntegrity
  migration004.up(target);

  // Position 9: sanitizeClientCodes
  migration007.up(target);

  return { ok: true };
}

function runStartupPipeline(db) {
  runOpenPhase(db);
  runInitPhase(db);
  return { ok: true };
}

module.exports = {
  runOpenPhase,
  runInitPhase,
  runStartupPipeline
};
