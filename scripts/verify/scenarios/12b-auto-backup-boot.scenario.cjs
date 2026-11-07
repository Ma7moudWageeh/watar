// Scenario 12b-auto-backup-boot: tests boot-time automatic backup scheduler and silent Telegram sync.
'use strict';

module.exports = {
  seed(db) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL DEFAULT ''
      );
    `);
    const upsert = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value");
    upsert.run('telegram_chat_id', '987654321');
    upsert.run('telegram_verified', '1');
    upsert.run('telegram_backup_enabled', '1');
    upsert.run('last_local_backup_timestamp', '1000');
    upsert.run('telegram_pending_sync', '1');
  },

  async run(h) {
    // 1. Initial state at boot before timer fires
    await h.call('getTelegramConfig at boot', 'backup:getTelegramConfig');
    await h.call('getAutoBackupsList at boot', 'backup:getAutoBackupsList');
    h.tree('boot-tree');

    // 2. Wait for 5-second boot timer in backup.ipc.js to execute runAutoDailyBackup
    await new Promise((resolve) => setTimeout(resolve, 5500));

    // 3. Inspect state after auto backup and telegram sync executed
    await h.call('getTelegramConfig after timer', 'backup:getTelegramConfig');
    await h.call('getAutoBackupsList after timer', 'backup:getAutoBackupsList');
    h.tree('after-timer-tree');
    await h.dump('after-boot-timer');
  }
};
