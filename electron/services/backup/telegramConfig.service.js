'use strict';

const fs = require('fs');
const path = require('path');
const { getUserDataDir } = require('../../core/paths');
const { EVENTS } = require('../../core/events');
const {
  OFFICIAL_BOT_TOKEN,
  OFFICIAL_BOT_USERNAME,
  sendTelegramMessage,
  sendBackupToTelegram
} = require('../../integrations/telegram/telegramHttp');
const { createOwnerSecurityOtpService } = require('../auth/ownerSecurityOtp.service');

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
  ownerSecurityOtpService,
  events,
  onTelegramChatIdChanged
} = {}) {
  let pendingVerification = {
    chatId: null,
    code: null,
    expiresAt: 0
  };
  const otpSvc = ownerSecurityOtpService || createOwnerSecurityOtpService({ repos, telegramClient });

  const resolveUserData = () => userDataDir || (platform && platform.getPath ? platform.getPath('userData') : getUserDataDir());

  function getActiveLinked() {
    const configMap = repos.backupData && typeof repos.backupData.getTelegramSettings === 'function'
      ? repos.backupData.getTelegramSettings()
      : {};
    const chatId = String(configMap.telegram_chat_id || '').trim();
    return { linked: configMap.telegram_verified === '1' && Boolean(chatId), chatId };
  }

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
      const active = getActiveLinked();
      if (active.linked && chatId !== undefined && String(chatId).trim() !== active.chatId) {
        return {
          success: false,
          code: 'TELEGRAM_LINK_LOCKED',
          error: 'Telegram is already linked. Verify disconnect OTP before changing Chat ID.'
        };
      }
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

      const active = getActiveLinked();
      if (active.linked && cleanChatId !== active.chatId) {
        return {
          success: false,
          code: 'TELEGRAM_LINK_LOCKED',
          error: 'Telegram is already linked. Verify disconnect OTP before linking another Chat ID.'
        };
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

  function performUnlink() {
    if (repos.backupData && typeof repos.backupData.disconnectTelegram === 'function') {
      repos.backupData.disconnectTelegram();
    } else if (repos.backupData && typeof repos.backupData.setSetting === 'function') {
      repos.backupData.setSetting('telegram_chat_id', '');
      repos.backupData.setSetting('telegram_verified', '0');
      repos.backupData.setSetting('telegram_backup_enabled', '0');
      repos.backupData.setSetting('telegram_pending_sync', '0');
    }
    pendingVerification = { chatId: null, code: null, expiresAt: 0 };
    if (events && typeof events.emit === 'function') {
      events.emit(EVENTS.TELEGRAM_LINK_CHANGED, { chatId: null });
    }
    if (typeof onTelegramChatIdChanged === 'function') {
      Promise.resolve(onTelegramChatIdChanged(null)).catch(() => {});
    }
  }

  async function disconnectTelegram() {
    try {
      const active = getActiveLinked();
      if (active.linked) {
        return {
          success: false,
          code: 'OTP_REQUIRED',
          error: 'Telegram disconnect requires OTP confirmation sent to your linked Telegram chat.'
        };
      }
      performUnlink();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async function requestTelegramDisconnectOtp() {
    return otpSvc.issueOtp({
      purpose: 'DISCONNECT_TELEGRAM',
      actionLabel: 'Disconnect Telegram Backup'
    });
  }

  async function confirmTelegramDisconnect(payloadOrCode = {}) {
    try {
      const code = typeof payloadOrCode === 'string'
        ? payloadOrCode
        : (payloadOrCode?.otpCode ?? payloadOrCode?.code ?? '');
      const verifyRes = await otpSvc.verifyOtp({
        purpose: 'DISCONNECT_TELEGRAM',
        code,
        actionLabel: 'Disconnect Telegram Backup'
      });
      if (!verifyRes.success) return verifyRes;

      await otpSvc.dispatchTelegramAlert(
        '*Gym Pro Security Notice*\n\nTelegram Backup has been disconnected from Gym Pro Desktop.',
        verifyRes.chatId
      );
      performUnlink();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  function getPendingVerification() {
    return { ...pendingVerification };
  }

  async function testTelegram(data = {}) {
    let tempZipPath = null;
    try {
      const configMap = repos.backupData ? repos.backupData.getTelegramSettings() : {};
      const chatId = (data.chatId || configMap.telegram_chat_id || '').trim();
      if (configMap.telegram_verified !== '1') {
        return { success: false, error: 'Telegram account is not verified. Please complete verification in Settings.' };
      }
      if (!chatId) {
        return { success: false, error: 'Account Link Code (Chat ID) is required. Please enter your Chat ID.' };
      }

      const userData = resolveUserData();
      const tempDir = path.join(userData, 'temp_tg_test');
      if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
      tempZipPath = path.join(tempDir, `AlphaGym_Backup_Test_${Date.now()}.zip`);
      if (!zipBackupService || typeof zipBackupService.createBackupArchive !== 'function') {
        throw new Error('Zip backup service not available');
      }
      const archiveResult = await zipBackupService.createBackupArchive(tempZipPath);
      const totalMembers = repos.backupData?.countClients ? repos.backupData.countClients() : 0;
      const appVersion = (platform?.getVersion && platform.getVersion()) || '1.0.15';
      const sendDocFn = telegramClient?.sendBackupToTelegram ? telegramClient.sendBackupToTelegram.bind(telegramClient) : sendBackupToTelegram;

      await sendDocFn(tempZipPath, OFFICIAL_BOT_TOKEN, chatId, { totalMembers, appVersion });
      const nowIso = new Date().toISOString();
      if (repos.backupData?.setSetting) repos.backupData.setSetting('telegram_last_sent_date', nowIso);
      return { success: true, sizeMB: archiveResult.sizeMB, lastSentDate: nowIso };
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
    requestTelegramDisconnectOtp,
    confirmTelegramDisconnect,
    testTelegram,
    getPendingVerification
  };
}

module.exports = {
  createTelegramConfigService
};
