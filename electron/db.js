const Database = require('better-sqlite3');
const { app } = require('electron');
const path = require('path');
const fs = require('fs');

const userDataPath = (app && typeof app.getPath === 'function') ? app.getPath('userData') : process.cwd();
if (!fs.existsSync(userDataPath)) {
  fs.mkdirSync(userDataPath, { recursive: true });
}

const dbPath = path.join(userDataPath, 'gym-pro.db');
let db;
try {
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  require('./core/db/migrations/001-legacy-status').up(db);

  require('./core/db/migrations/002-users-v2').up(db);

  require('./core/db/migrations/003-single-owner').up(db);

  function ensureSchemaIntegrity(dbInstance) {
    require('./core/db/migrations/004-schema-integrity').up(dbInstance);
  }

  ensureSchemaIntegrity(db);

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

  require('./core/db/migrations/005-plans-view').up(db);

  require('./core/db/migrations/006-subscriptions-v2').up(db);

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

} catch (err) {
  console.error('Failed to initialize database:', err);
}

module.exports = db;

const subscriptionSync = require('./services/subscriptionSync.service');

function addDays(dateStr, days) {
  return subscriptionSync.addDays(dateStr, days);
}

function daysBetween(fromDateStr, toDateStr) {
  return subscriptionSync.daysBetween(fromDateStr, toDateStr);
}

function unfreezeSubscriptionRecord(target, sub, today) {
  return subscriptionSync.unfreezeSubscriptionRecord(target, sub, today);
}

// Central auto-expiration + timed freeze sync
function syncAllSubscriptionStatuses(dbInstance) {
  return subscriptionSync.syncAllSubscriptionStatuses(dbInstance || db);
}

module.exports.ensureSchemaIntegrity = ensureSchemaIntegrity;
module.exports.syncAllSubscriptionStatuses = syncAllSubscriptionStatuses;
module.exports.unfreezeSubscriptionRecord = unfreezeSubscriptionRecord;
module.exports.addDays = addDays;
module.exports.daysBetween = daysBetween;
