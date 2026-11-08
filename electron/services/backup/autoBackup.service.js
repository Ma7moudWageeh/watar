'use strict';

const fs = require('fs');
const path = require('path');
const { getUserDataDir } = require('../../core/paths');
const { EVENTS } = require('../../core/events');
const {
  OFFICIAL_BOT_TOKEN,
  sendBackupToTelegram
} = require('../../integrations/telegram/telegramHttp');

/**
 * Service managing automated daily local snapshots and silent Telegram dispatch.
 */
function createAutoBackupService({
  db,
  repos = {},
  platform,
  userDataDir,
  zipBackupService,
  telegramClient,
  events
} = {}) {
  const resolveUserData = () => userDataDir || (platform && platform.getPath ? platform.getPath('userData') : getUserDataDir());

  function pruneAutoBackups(maxSnapshots = 7) {
    const userData = resolveUserData();
    const autoBackupsDir = path.join(userData, 'auto_backups');
    if (!fs.existsSync(autoBackupsDir)) return;

    try {
      const files = fs.readdirSync(autoBackupsDir)
        .filter((f) => f.startsWith('auto_backup_') && f.endsWith('.zip'))
        .map((f) => ({
          name: f,
          fullPath: path.join(autoBackupsDir, f),
          time: fs.statSync(path.join(autoBackupsDir, f)).mtimeMs
        }))
        .sort((a, b) => b.time - a.time);

      if (files.length > maxSnapshots) {
        for (let i = maxSnapshots; i < files.length; i++) {
          try {
            fs.unlinkSync(files[i].fullPath);
            console.log(`[AutoBackup] Pruned older backup: ${files[i].name}`);
          } catch (e) {}
        }
      }
    } catch (pruneErr) {
      console.warn('[AutoBackup] Prune warning:', pruneErr.message);
    }
  }

  async function runAutoDailyBackup() {
    try {
      const userData = resolveUserData();
      const autoBackupsDir = path.join(userData, 'auto_backups');
      if (!fs.existsSync(autoBackupsDir)) {
        fs.mkdirSync(autoBackupsDir, { recursive: true });
      }

      const tgConfig = repos.backupData
        ? repos.backupData.getTelegramConfigMap()
        : {};

      const lastLocalTs = tgConfig.last_local_backup_timestamp
        ? parseInt(tgConfig.last_local_backup_timestamp, 10)
        : 0;

      const now = Date.now();
      const todayStr = new Date().toISOString().split('T')[0];
      const todayBackupFile = path.join(autoBackupsDir, `auto_backup_${todayStr}.zip`);

      // Automated daily backups trigger every 24 hours locally regardless of internet connection
      const is24HoursPassed = (now - lastLocalTs) >= (24 * 60 * 60 * 1000);
      const shouldCreateSnapshot = !fs.existsSync(todayBackupFile) || is24HoursPassed;

      if (shouldCreateSnapshot) {
        console.log(`[AutoBackup] Generating 24-hour local snapshot: auto_backup_${todayStr}.zip`);
        if (zipBackupService && typeof zipBackupService.createBackupArchive === 'function') {
          await zipBackupService.createBackupArchive(todayBackupFile);
        }

        if (repos.backupData && typeof repos.backupData.setLastLocalBackupTimestamp === 'function') {
          repos.backupData.setLastLocalBackupTimestamp(String(now));
        }
        console.log(`[AutoBackup] Local snapshot saved successfully at ${todayBackupFile}`);
      }

      // Retain strictly the last 7 daily snapshots to prevent disk bloat
      pruneAutoBackups(7);

      // Telegram Cloud Auto-Dispatch & Offline Pending Sync Queue
      const isTgEnabled = tgConfig.telegram_backup_enabled === '1';
      const isVerified = tgConfig.telegram_verified === '1';
      const chatId = (tgConfig.telegram_chat_id || '').trim();
      const lastSent = tgConfig.telegram_last_sent_date || '';
      const effectiveToken = OFFICIAL_BOT_TOKEN;

      if (isTgEnabled && isVerified && chatId && effectiveToken) {
        const alreadySentToday = lastSent && lastSent.startsWith(todayStr);

        if (!alreadySentToday && fs.existsSync(todayBackupFile)) {
          console.log('[AutoBackup] Attempting silent daily dispatch to Telegram...');
          let totalMembers = 0;
          if (repos.backupData && typeof repos.backupData.countClients === 'function') {
            totalMembers = repos.backupData.countClients();
          }

          const appVersion = (platform && platform.getVersion && platform.getVersion()) || '1.0.15';
          const sendDocFn = (telegramClient && typeof telegramClient.sendBackupToTelegram === 'function')
            ? telegramClient.sendBackupToTelegram.bind(telegramClient)
            : sendBackupToTelegram;

          try {
            await sendDocFn(todayBackupFile, effectiveToken, chatId, {
              totalMembers,
              appVersion
            });

            const nowIso = new Date().toISOString();
            if (repos.backupData) {
              if (typeof repos.backupData.updateTelegramSentTimestamps === 'function') {
                repos.backupData.updateTelegramSentTimestamps(nowIso, now);
              }
              if (typeof repos.backupData.setPendingSync === 'function') {
                repos.backupData.setPendingSync(false);
              }
            }

            if (events && typeof events.emit === 'function') {
              events.emit(EVENTS.BACKUP_DISPATCHED, { path: todayBackupFile, timestamp: nowIso });
            }

            console.log('[AutoBackup] Daily backup successfully sent to Telegram.');
          } catch (tgErr) {
            // If offline or network error, keep local file safe and mark as pending sync
            console.warn('[AutoBackup] Telegram dispatch failed (offline/network error); marked pending sync:', tgErr.message);
            if (repos.backupData && typeof repos.backupData.setPendingSync === 'function') {
              repos.backupData.setPendingSync(true);
            }
          }
        }
      }
    } catch (err) {
      console.error('[AutoBackup] Error executing auto snapshot:', err.message);
    }
  }

  return {
    runAutoDailyBackup,
    pruneAutoBackups
  };
}

module.exports = {
  createAutoBackupService
};
