// Scenario 12-telegram-queue: covers Telegram configuration, OTP verification flow, test dispatches, offline queueing, and single-newest file sync invariant.
'use strict';
const path = require('path');
const fs = require('fs');

module.exports = async function run(h) {
  // 1. Initial config check
  await h.call('getTelegramConfig initial', 'backup:getTelegramConfig');

  // 2. saveTelegramConfig
  await h.call('saveTelegramConfig valid', 'backup:saveTelegramConfig', { chatId: '123456789', enabled: true });
  await h.call('getTelegramConfig after valid save', 'backup:getTelegramConfig');

  await h.call('saveTelegramConfig partial', 'backup:saveTelegramConfig', { chatId: '987654321' });
  await h.call('getTelegramConfig after partial save', 'backup:getTelegramConfig');

  await h.call('saveTelegramConfig empty', 'backup:saveTelegramConfig', {});
  await h.call('getTelegramConfig after empty save', 'backup:getTelegramConfig');

  // 3. testTelegram while unverified (should fail)
  await h.call('testTelegram unverified', 'backup:testTelegram', { chatId: '987654321' });

  // 4. sendVerificationCode
  await h.call('sendVerificationCode empty', 'backup:sendVerificationCode', '');
  await h.call('sendVerificationCode valid', 'backup:sendVerificationCode', '987654321');

  // 5. confirmVerificationCode
  // 5a. Wrong code
  await h.call('confirmVerificationCode wrong code', 'backup:confirmVerificationCode', '000000');

  // 5b. Valid code (deterministic from seeded Math.random)
  await h.call('confirmVerificationCode valid code', 'backup:confirmVerificationCode', '332011');
  await h.call('getTelegramConfig after confirmed verification', 'backup:getTelegramConfig');

  // 6. testTelegram when verified
  // 6a. Online test (success)
  await h.call('testTelegram online ok', 'backup:testTelegram');

  // 6b. Handler returns Telegram API error
  h.netHandler(() => ({ status: 200, body: '{"ok":false,"description":"Bot was blocked by the user"}' }));
  await h.call('testTelegram telegram error', 'backup:testTelegram');
  h.netHandler(null);

  // 6c. Offline test
  h.offline(true);
  await h.call('testTelegram offline error', 'backup:testTelegram');
  h.offline(false);

  // 7. disconnectTelegram
  await h.call('disconnectTelegram', 'backup:disconnectTelegram');
  await h.call('getTelegramConfig after disconnect', 'backup:getTelegramConfig');

  // 8. Offline Queue Invariant: 5 backups queued offline, only the newest is synced on reconnect
  // Re-verify and enable telegram settings
  h.sql("UPDATE settings SET value = '1' WHERE key IN ('telegram_verified', 'telegram_backup_enabled')");
  h.sql("UPDATE settings SET value = '987654321' WHERE key = 'telegram_chat_id'");
  h.sql("UPDATE settings SET value = '1' WHERE key = 'telegram_pending_sync'");

  const autoBackupsDir = path.join(h.ctl.userData, 'auto_backups');
  fs.mkdirSync(autoBackupsDir, { recursive: true });

  const p1 = path.join(autoBackupsDir, 'auto_backup_1.zip');
  const p2 = path.join(autoBackupsDir, 'auto_backup_2.zip');
  const p3 = path.join(autoBackupsDir, 'auto_backup_3.zip');
  const p4 = path.join(autoBackupsDir, 'auto_backup_4.zip');
  const p5 = path.join(autoBackupsDir, 'auto_backup_5.zip');

  h.offline(true);
  h.dialogs({ save: [p1, p2, p3, p4, p5] });

  for (let i = 1; i <= 5; i++) {
    await h.call('create backup ' + i + ' offline', 'backup:create', { userRole: 'owner' });
    const targetFile = path.join(autoBackupsDir, 'auto_backup_' + i + '.zip');
    if (fs.existsSync(targetFile)) {
      // Set distinct deterministic mtime (1000s, 2000s, 3000s, 4000s, 5000s)
      fs.utimesSync(targetFile, 1000 * i, 1000 * i);
    }
  }

  // Restore network and sync pending
  h.offline(false);
  await h.call('retry pending sync single newest', 'backup:retryPendingSync');
  await h.call('getTelegramConfig after sync', 'backup:getTelegramConfig');

  h.tree('final-auto-backups-tree');
  await h.dump('final-telegram-queue');
};
