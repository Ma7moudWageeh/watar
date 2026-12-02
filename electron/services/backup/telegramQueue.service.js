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
 * Service managing offline Telegram synchronization queue with the single-newest file invariant.
 */
function createTelegramQueueService({
  repos = {},
  platform,
  userDataDir,
  telegramClient,
  events
} = {}) {
  const resolveUserData = () => userDataDir || (platform && platform.getPath ? platform.getPath('userData') : getUserDataDir());

  async function syncPendingTelegramBackup() {
    try {
      const tgConfig = repos.backupData
        ? repos.backupData.getTelegramConfigMap()
        : {};

      const isTgEnabled = tgConfig.telegram_backup_enabled === '1';
      const isVerified = tgConfig.telegram_verified === '1';
      const isPending = tgConfig.telegram_pending_sync === '1';
      const chatId = (tgConfig.telegram_chat_id || '').trim();
      const effectiveToken = OFFICIAL_BOT_TOKEN;

      if (!isTgEnabled || !isVerified || !chatId || !effectiveToken) {
        return { success: false, reason: 'Telegram sync not configured or not verified.' };
      }

      if (!isPending) {
        return { success: true, pending: false, message: 'No pending backup to sync.' };
      }

      const userData = resolveUserData();
      const autoBackupsDir = path.join(userData, 'auto_backups');
      if (!fs.existsSync(autoBackupsDir)) {
        return { success: false, error: 'No backup directory found.' };
      }

      const files = fs.readdirSync(autoBackupsDir)
        .filter((f) => f.endsWith('.zip'))
        .map((f) => {
          const fullPath = path.join(autoBackupsDir, f);
          const stats = fs.statSync(fullPath);
          return {
            name: f,
            fullPath,
            mtimeMs: stats.mtimeMs
          };
        })
        .sort((a, b) => b.mtimeMs - a.mtimeMs);

      if (files.length === 0) {
        if (repos.backupData && typeof repos.backupData.setPendingSync === 'function') {
          repos.backupData.setPendingSync(false);
        }
        return { success: true, message: 'No backup archives found to sync.' };
      }

      // STRICT REQUIREMENT: Send ONLY the single newest snapshot. Ignore/skip older accumulated snapshots.
      const newestSnapshot = files[0];
      console.log(`[AutoBackup] Syncing ONLY most recent snapshot to Telegram: ${newestSnapshot.name} (skipping ${files.length - 1} older files)`);

      let totalMembers = 0;
      if (repos.backupData && typeof repos.backupData.countClients === 'function') {
        totalMembers = repos.backupData.countClients();
      }

      const appVersion = (platform && platform.getVersion && platform.getVersion()) || '1.0.15';
      const sendDocFn = (telegramClient && typeof telegramClient.sendBackupToTelegram === 'function')
        ? telegramClient.sendBackupToTelegram.bind(telegramClient)
        : sendBackupToTelegram;

      await sendDocFn(newestSnapshot.fullPath, effectiveToken, chatId, {
        totalMembers,
        appVersion
      });

      const now = Date.now();
      const nowIso = new Date(now).toISOString();

      if (repos.backupData) {
        if (typeof repos.backupData.updateTelegramSentTimestamps === 'function') {
          repos.backupData.updateTelegramSentTimestamps(nowIso, now);
        }
        if (typeof repos.backupData.setPendingSync === 'function') {
          repos.backupData.setPendingSync(false);
        }
      }

      if (events && typeof events.emit === 'function') {
        events.emit(EVENTS.BACKUP_DISPATCHED, { path: newestSnapshot.fullPath, timestamp: nowIso });
      }

      console.log(`[AutoBackup] Successfully synced newest snapshot (${newestSnapshot.name}) to Telegram. Pending sync cleared.`);
      return { success: true, syncedFile: newestSnapshot.name };
    } catch (err) {
      console.warn('[AutoBackup] Pending sync attempt failed (still offline or network error):', err.message);
      // Keep telegram_pending_sync = '1'
      return { success: false, error: err.message, pending: true };
    }
  }

  async function retryPendingSync() {
    return syncPendingTelegramBackup();
  }

  return {
    syncPendingTelegramBackup,
    retryPendingSync
  };
}

module.exports = {
  createTelegramQueueService
};
