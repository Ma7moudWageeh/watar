'use strict';

const STATEMENT_NAMES = Object.freeze([
  'users',
  'packages',
  'clients',
  'subscriptions',
  'payments',
  'body_progress',
  'expenses',
  'alerts',
  'transactions',
  'settings',
  'checkins'
]);

const TABLE_STATEMENTS = Object.freeze([
  `CREATE TABLE IF NOT EXISTS users (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name   TEXT    NOT NULL,
      username    TEXT    NOT NULL UNIQUE,
      password    TEXT    NOT NULL,
      role        TEXT    NOT NULL CHECK(role IN ('owner','reception')),
      master_pin  TEXT,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,

  `CREATE TABLE IF NOT EXISTS packages (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      title         TEXT    NOT NULL,
      description   TEXT,
      duration_days INTEGER NOT NULL,
      default_price REAL    NOT NULL,
      is_active     INTEGER NOT NULL DEFAULT 1,
      created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,

  `CREATE TABLE IF NOT EXISTS clients (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      name            TEXT    NOT NULL,
      phone           TEXT    NOT NULL,
      date_of_birth   TEXT,
      height_cm       REAL,
      weight_kg       REAL    NOT NULL,
      area            TEXT,
      other_sports    TEXT,
      injuries        TEXT,
      has_conditions  INTEGER NOT NULL DEFAULT 0,
      medical_details TEXT,
      client_code     TEXT UNIQUE,
      emergency_contact TEXT,
      national_id     TEXT,
      gender          TEXT,
      notes           TEXT,
      remaining_debt  REAL DEFAULT 0,
      is_pending_activation INTEGER DEFAULT 0,
      start_date      TEXT,
      end_date        TEXT,
      status          TEXT DEFAULT 'active',
      registered_at   DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,

  `CREATE TABLE IF NOT EXISTS subscriptions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id   INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      package_id  INTEGER REFERENCES packages(id),
      start_date  TEXT,
      end_date    TEXT,
      duration_days INTEGER DEFAULT 30,
      price       REAL    DEFAULT 0,
      paid_amount REAL    DEFAULT 0,
      remaining_amount REAL DEFAULT 0,
      is_deferred INTEGER DEFAULT 0,
      status      TEXT    NOT NULL DEFAULT 'active',
      frozen_on   TEXT,
      frozen_days INTEGER DEFAULT 0,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,

  `CREATE TABLE IF NOT EXISTS payments (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id       INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      subscription_id INTEGER REFERENCES subscriptions(id),
      amount          REAL    NOT NULL,
      type            TEXT    NOT NULL DEFAULT 'subscription',
      note            TEXT,
      paid_at         DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,

  `CREATE TABLE IF NOT EXISTS body_progress (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id   INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      weight_kg   REAL,
      notes       TEXT,
      logged_at   DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,

  `CREATE TABLE IF NOT EXISTS expenses (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT    NOT NULL,
      amount      REAL    NOT NULL,
      category    TEXT,
      description TEXT,
      expense_date TEXT   NOT NULL,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,

  `CREATE TABLE IF NOT EXISTS alerts (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id   INTEGER REFERENCES clients(id) ON DELETE CASCADE,
      type        TEXT    NOT NULL CHECK(type IN ('expiry','birthday')),
      priority    TEXT    NOT NULL DEFAULT 'normal' CHECK(priority IN ('normal','high')),
      is_read     INTEGER NOT NULL DEFAULT 0,
      is_dismissed INTEGER NOT NULL DEFAULT 0,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,

  `CREATE TABLE IF NOT EXISTS transactions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id   INTEGER REFERENCES clients(id) ON DELETE CASCADE,
      type        TEXT    NOT NULL,
      amount      REAL    NOT NULL,
      category    TEXT,
      date        TEXT,
      notes       TEXT,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,

  `CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT ''
    );`,

  `CREATE TABLE IF NOT EXISTS checkins (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id    INTEGER REFERENCES clients(id) ON DELETE CASCADE,
        checkin_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        notes        TEXT,
        created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
      );`
]);

const INDEX_STATEMENTS = Object.freeze([
  `CREATE INDEX IF NOT EXISTS idx_clients_phone ON clients(phone);`,
  `CREATE INDEX IF NOT EXISTS idx_subscriptions_client ON subscriptions(client_id);`,
  `CREATE INDEX IF NOT EXISTS idx_payments_client ON payments(client_id);`,
  `CREATE INDEX IF NOT EXISTS idx_alerts_read ON alerts(is_read, is_dismissed);`,
  `CREATE INDEX IF NOT EXISTS idx_checkins_client ON checkins(client_id);`
]);

module.exports = {
  STATEMENT_NAMES,
  TABLE_STATEMENTS,
  INDEX_STATEMENTS
};
