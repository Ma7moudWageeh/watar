'use strict';

const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const { getUserDataDir } = require('../../core/paths');
const { EVENTS } = require('../../core/events');
const {
  OFFICIAL_BOT_TOKEN,
  OFFICIAL_BOT_USERNAME,
  sendTelegramMessage,
  sendBackupToTelegram
} = require('../../integrations/telegram/telegramHttp');

/**
 * Service managing Telegram integration configurations, OTP verification, and test connectivity.
 */
function createTelegramConfigService({
  db,
  repos = {},
  platform,
  userDataDir,
  zipBackupService,
  telegramClient,
  events,
  onTelegramChatIdChanged
} = {}) {
  let pendingVerification = {
    chatId: null,
    code: null,
    expiresAt: 0
  };

  const resolveUserData = () => userDataDir || (platform && platform.getPath ? platform.getPath('userData') : getUserDataDir());

  async function getTelegramConfig() {
    try {
      const configMap = repos.backupData
        ? repos.backupData.getTelegramSettings()
        : {};

      return {
        success: true,
        chatId: configMap.telegram_chat_id || '',
        enabled: configMap.telegram_backup_enabled === '1',
        verified: configMap.telegram_verified === '1',
        pendingSync: configMap.telegram_pending_sync === '1',
        lastSentDate: configMap.telegram_last_sent_date || null,
        officialBotUsername: OFFICIAL_BOT_USERNAME
      };
    } catch (err) {
      console.error('[backup:getTelegramConfig] Error:', err);
      return { success: false, error: err.message };
    }
  }

  async function saveTelegramConfig(data = {}) {
    try {
      const { chatId, enabled } = data;
      if (repos.backupData && typeof repos.backupData.saveTelegramConfig === 'function') {
        repos.backupData.saveTelegramConfig({ chatId, enabled });
      }
      return { success: true };
    } catch (err) {
      console.error('[backup:saveTelegramConfig] Error:', err);
      return { success: false, error: err.message };
    }
  }

  async function sendVerificationCode(chatId) {
    try {
      const cleanChatId = chatId ? String(chatId).trim() : '';
      if (!cleanChatId) {
        return { success: false, error: 'Please enter your Account Link Code (Chat ID) first.' };
      }

      // Generate random 6-digit numeric OTP
      const generatedCode = Math.floor(100000 + Math.random() * 900000).toString();

      // Cache verification for 5 minutes
      pendingVerification = {
        chatId: cleanChatId,
        code: generatedCode,
        expiresAt: Date.now() + 5 * 60 * 1000
      };

      const messageText = [
        '🔐 *Gym Pro Desktop Verification*',
        '',
        'Your 6-digit confirmation code is:',
        `*${generatedCode}*`,
        '',
        '_Enter this code in your Gym Pro Settings to verify your backup destination. This code expires in 5 minutes._'
      ].join('\n');

      const sendFn = (telegramClient && typeof telegramClient.sendMessage === 'function')
        ? telegramClient.sendMessage.bind(telegramClient)
        : sendTelegramMessage;

      return await sendFn({
        botToken: OFFICIAL_BOT_TOKEN,
        chatId: cleanChatId,
        text: messageText,
        parseMode: 'Markdown'
      });
    } catch (err) {
      console.error('[backup:sendVerificationCode] Error:', err);
      return { success: false, error: err.message || 'Network error while contacting Telegram.' };
    }
  }

  async function confirmVerificationCode(inputCode) {
    try {
      const cleanCode = inputCode ? String(inputCode).trim() : '';
      if (!cleanCode) {
        return { success: false, error: 'Please enter the 6-digit verification code.' };
      }

      if (!pendingVerification.code || Date.now() >= pendingVerification.expiresAt) {
        return { success: false, error: 'Invalid or expired verification code. Please request a new code.' };
      }

      if (cleanCode !== pendingVerification.code) {
        return { success: false, error: 'Invalid verification code. Please check and try again.' };
      }

      const verifiedChatId = pendingVerification.chatId;
      if (repos.backupData && typeof repos.backupData.setSetting === 'function') {
        repos.backupData.setSetting('telegram_chat_id', verifiedChatId);
        repos.backupData.setSetting('telegram_verified', '1');
        repos.backupData.setSetting('telegram_backup_enabled', '1');
      }

      pendingVerification = { chatId: null, code: null, expiresAt: 0 };

      if (events && typeof events.emit === 'function') {
        events.emit(EVENTS.TELEGRAM_LINK_CHANGED, { chatId: verifiedChatId });
      }
      if (typeof onTelegramChatIdChanged === 'function') {
        Promise.resolve(onTelegramChatIdChanged(verifiedChatId)).catch(() => {});
      }

      return { success: true, chatId: verifiedChatId };
    } catch (err) {
      console.error('[backup:confirmVerificationCode] Error:', err);
      return { success: false, error: err.message };
    }
  }

  async function disconnectTelegram() {
    try {
      if (repos.backupData && typeof repos.backupData.setSetting === 'function') {
        repos.backupData.setSetting('telegram_verified', '0');
        repos.backupData.setSetting('telegram_backup_enabled', '0');
      }

      pendingVerification = { chatId: null, code: null, expiresAt: 0 };

      if (events && typeof events.emit === 'function') {
        events.emit(EVENTS.TELEGRAM_LINK_CHANGED, { chatId: null });
      }
      if (typeof onTelegramChatIdChanged === 'function') {
        Promise.resolve(onTelegramChatIdChanged(null)).catch(() => {});
      }

      return { success: true };
    } catch (err) {
      console.error('[backup:disconnectTelegram] Error:', err);
      return { success: false, error: err.message };
    }
  }

  function getPendingVerification() {
    return { ...pendingVerification };
  }

  async function testTelegram(data = {}) {
    let tempZipPath = null;
    try {
      let chatId = (data.chatId || '').trim();

      const configMap = repos.backupData
        ? repos.backupData.getTelegramSettings()
        : {};

      if (!chatId) chatId = (configMap.telegram_chat_id || '').trim();

      if (configMap.telegram_verified !== '1') {
        return { success: false, error: 'Telegram account is not verified. Please complete verification in Settings.' };
      }

      if (!chatId) {
        return { success: false, error: 'Account Link Code (Chat ID) is required. Please enter your Chat ID.' };
      }

      const effectiveToken = OFFICIAL_BOT_TOKEN;
      const userData = resolveUserData();
      const tempDir = path.join(userData, 'temp_tg_test');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      tempZipPath = path.join(tempDir, `AlphaGym_Backup_Test_${Date.now()}.zip`);
      if (!zipBackupService || typeof zipBackupService.createBackupArchive !== 'function') {
        throw new Error('Zip backup service not available');
      }
      const archiveResult = await zipBackupService.createBackupArchive(tempZipPath);

      let totalMembers = 0;
      if (repos.backupData && typeof repos.backupData.countClients === 'function') {
        totalMembers = repos.backupData.countClients();
      }

      const appVersion = (platform && platform.getVersion && platform.getVersion()) || '1.0.15';
      const sendDocFn = (telegramClient && typeof telegramClient.sendBackupToTelegram === 'function')
        ? telegramClient.sendBackupToTelegram.bind(telegramClient)
        : sendBackupToTelegram;

      await sendDocFn(tempZipPath, effectiveToken, chatId, {
        totalMembers,
        appVersion
      });

      const nowIso = new Date().toISOString();
      if (repos.backupData && typeof repos.backupData.setSetting === 'function') {
        repos.backupData.setSetting('telegram_last_sent_date', nowIso);
      }

      return {
        success: true,
        sizeMB: archiveResult.sizeMB,
        lastSentDate: nowIso
      };
    } catch (err) {
      console.error('[backup:testTelegram] Error:', err);
      return { success: false, error: err.message };
    } finally {
      if (tempZipPath && fs.existsSync(tempZipPath)) {
        try { fs.unlinkSync(tempZipPath); } catch (e) {}
      }
    }
  }

  return {
    getTelegramConfig,
    saveTelegramConfig,
    sendVerificationCode,
    confirmVerificationCode,
    disconnectTelegram,
    testTelegram,
    getPendingVerification
  };
}

module.exports = {
  createTelegramConfigService
};
