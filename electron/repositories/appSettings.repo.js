'use strict';

function createAppSettingsRepository(db) {
  return {
    getValue(key) {
      return db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    },

    setValue(key, value) {
      return db.prepare(`
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `).run(key, value);
    },

    getByKeys(keys) {
      if (!keys || !keys.length) return [];
      const placeholders = keys.map(() => '?').join(',');
      return db.prepare(`SELECT key, value FROM settings WHERE key IN (${placeholders})`).all(...keys);
    },

    ensureDefaults(keys) {
      const insertSetting = db.prepare(
        'INSERT OR IGNORE INTO settings (key, value) VALUES (?, \'\')'
      );
      for (const key of keys) {
        insertSetting.run(key);
      }
    }
  };
}

module.exports = { createAppSettingsRepository };
