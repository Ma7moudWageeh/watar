'use strict';

function up(db) {
  try {
    const userTableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
    if (userTableInfo && userTableInfo.sql && userTableInfo.sql.includes("'admin'")) {
      db.transaction(() => {
        db.exec(`
          CREATE TABLE users_v2 (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name   TEXT    NOT NULL,
            username    TEXT    NOT NULL UNIQUE,
            password    TEXT    NOT NULL,
            role        TEXT    NOT NULL CHECK(role IN ('owner','reception')),
            master_pin  TEXT,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            security_pin TEXT
          );
          INSERT INTO users_v2 (id, full_name, username, password, role, master_pin, created_at, security_pin)
          SELECT id, full_name, username, password,
            CASE WHEN id = (SELECT id FROM users ORDER BY id ASC LIMIT 1) THEN 'owner' ELSE 'reception' END,
            master_pin, created_at, security_pin
          FROM users;
          DROP TABLE users;
          ALTER TABLE users_v2 RENAME TO users;
        `);
      })();
    }
  } catch (e) {
    console.error('Users table schema migration error:', e);
  }
}

module.exports = {
  id: '002-users-v2',
  up
};
