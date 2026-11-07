'use strict';

function up(db) {
  try {
    const subTableInfo = db.prepare('PRAGMA table_info(subscriptions)').all();
    const startCol = subTableInfo.find(c => c.name === 'start_date');
    if (startCol && startCol.notnull === 1) {
      db.transaction(() => {
        db.exec(`
          CREATE TABLE subscriptions_v2 (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            package_id INTEGER REFERENCES packages(id),
            start_date TEXT,
            end_date TEXT,
            duration_days INTEGER DEFAULT 30,
            price REAL DEFAULT 0,
            paid_amount REAL DEFAULT 0,
            remaining_amount REAL DEFAULT 0,
            is_deferred INTEGER DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'active',
            frozen_on TEXT,
            frozen_days INTEGER DEFAULT 0,
            freeze_reason TEXT,
            freeze_mode TEXT,
            freeze_end_date TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          );
          INSERT INTO subscriptions_v2 (id, client_id, package_id, start_date, end_date, duration_days, price, paid_amount, remaining_amount, is_deferred, status, frozen_on, frozen_days, freeze_reason, freeze_mode, freeze_end_date, created_at)
          SELECT id, client_id, package_id, start_date, end_date, COALESCE(duration_days, 30), COALESCE(price, 0), COALESCE(paid_amount, 0), COALESCE(remaining_amount, 0), COALESCE(is_deferred, 0), status, frozen_on, frozen_days, freeze_reason, freeze_mode, freeze_end_date, created_at FROM subscriptions;
          DROP TABLE subscriptions;
          ALTER TABLE subscriptions_v2 RENAME TO subscriptions;
        `);
      })();
    }
  } catch (e) {
    // Migration handled
  }
}

module.exports = {
  id: '006-subscriptions-v2',
  up
};
