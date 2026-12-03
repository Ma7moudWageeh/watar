'use strict';

const crypto = require('crypto');
const { sendTelegramMessage } = require('../../integrations/telegram/telegramHttp');

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_INVALID_ATTEMPTS = 5;
const PASSWORD_FAILURE_ALERT_THRESHOLD = 3;

const VALID_PURPOSES = new Set([
  'CHANGE_PASSWORD',
  'RESET_PASSWORD',
  'DISCONNECT_TELEGRAM'
]);

function maskChatId(chatId) {
  const s = String(chatId || '').trim();
  if (s.length <= 4) return s;
  return `${'*'.repeat(Math.max(2, s.length - 4))}${s.slice(-4)}`;
}

function createOwnerSecurityOtpService(deps = {}) {
  const {
    repos = {},
    clock = () => Date.now(),
    randomInt = (min, max) => crypto.randomInt(min, max),
    telegramClient = null
  } = deps;

  const challenges = new Map();
  const lastSentAtByPurpose = new Map();
  let wrongCurrentPasswordStreak = 0;

  const nowMs = () => (typeof clock === 'function' ? Number(clock()) : Date.now());

  const getSendMessageFn = () => {
    if (telegramClient && typeof telegramClient.sendMessage === 'function') {
      return telegramClient.sendMessage.bind(telegramClient);
    }
    return sendTelegramMessage;
  };

  function getLinkedTelegramStatus() {
    const configMap = repos.backupData && typeof repos.backupData.getTelegramSettings === 'function'
      ? repos.backupData.getTelegramSettings()
      : {};
    const chatId = String(configMap.telegram_chat_id || '').trim();
    const verified = configMap.telegram_verified === '1';
    return {
      linked: Boolean(verified && chatId),
      chatId,
      maskedChatId: maskChatId(chatId)
    };
  }

  async function dispatchTelegramAlert(text, explicitChatId = null) {
    const target = getLinkedTelegramStatus();
    const chatId = String(explicitChatId || target.chatId || '').trim();
    if (!chatId) {
      return { success: false, code: 'TELEGRAM_NOT_LINKED', error: 'Telegram backup is not linked.' };
    }

    try {
      const sendFn = getSendMessageFn();
      const res = await sendFn({
        chatId,
        text,
        parseMode: 'Markdown'
      });
      if (res && res.success) {
        return { success: true };
      }
      return {
        success: false,
        code: 'TELEGRAM_UNREACHABLE',
        error: (res && res.error) || 'Failed to deliver Telegram message.'
      };
    } catch (err) {
      return {
        success: false,
        code: 'TELEGRAM_UNREACHABLE',
        error: err?.message || 'Unable to reach Telegram. Check your internet connection.'
      };
    }
  }

  async function issueOtp({ purpose, actionLabel = 'Security Verification' } = {}) {
    if (!VALID_PURPOSES.has(purpose)) {
      return { success: false, code: 'INVALID_PURPOSE', error: 'Unsupported security action.' };
    }

    const link = getLinkedTelegramStatus();
    if (!link.linked) {
      return {
        success: false,
        code: 'TELEGRAM_NOT_LINKED',
        error: 'Telegram Backup must be linked and verified first to receive security verification codes.'
      };
    }

    const now = nowMs();
    const lastSentAt = lastSentAtByPurpose.get(purpose) || 0;
    const elapsed = now - lastSentAt;
    if (lastSentAt > 0 && elapsed < RESEND_COOLDOWN_MS) {
      const cooldownSeconds = Math.max(1, Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000));
      return {
        success: false,
        code: 'COOLDOWN',
        cooldownSeconds,
        error: `Please wait ${cooldownSeconds}s before requesting another code.`
      };
    }

    const code = String(randomInt(100000, 1000000));
    const messageText = [
      '*Gym Pro Security Verification*',
      '',
      `Action: *${actionLabel}*`,
      `Your 6-digit verification code is: *${code}*`,
      '',
      'This code expires in 5 minutes and can only be used once. If you did not request this, secure your PC immediately.'
    ].join('\n');

    const sent = await dispatchTelegramAlert(messageText, link.chatId);
    if (!sent.success) {
      return {
        success: false,
        code: sent.code || 'TELEGRAM_UNREACHABLE',
        error: sent.error || 'Could not send OTP to Telegram. Check internet connectivity.'
      };
    }

    challenges.set(purpose, {
      code,
      chatId: link.chatId,
      expiresAt: now + OTP_TTL_MS,
      attempts: 0
    });
    lastSentAtByPurpose.set(purpose, now);

    return {
      success: true,
      cooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      maskedChatId: link.maskedChatId
    };
  }

  async function verifyOtp({ purpose, code, actionLabel = 'Security Action' } = {}) {
    if (!VALID_PURPOSES.has(purpose)) {
      return { success: false, code: 'INVALID_PURPOSE', error: 'Unsupported security action.' };
    }

    const cleanCode = String(code ?? '').trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      return { success: false, code: 'INVALID_FORMAT', error: 'Enter the 6-digit verification code.' };
    }

    const record = challenges.get(purpose);
    if (!record) {
      return {
        success: false,
        code: 'NO_ACTIVE_OTP',
        error: 'No active verification code found. Please request a new code.'
      };
    }

    const now = nowMs();
    if (now >= record.expiresAt) {
      challenges.delete(purpose);
      return {
        success: false,
        code: 'OTP_EXPIRED',
        error: 'Verification code has expired. Please request a new code.'
      };
    }

    if (cleanCode !== record.code) {
      record.attempts += 1;
      if (record.attempts >= MAX_INVALID_ATTEMPTS) {
        challenges.delete(purpose);
        await dispatchTelegramAlert(
          [
            '*Gym Pro Security Alert*',
            '',
            `5 invalid verification attempts detected for *${actionLabel}*.`,
            'The active verification code has been invalidated.'
          ].join('\n'),
          record.chatId
        );
        return {
          success: false,
          code: 'OTP_LOCKED',
          attemptsRemaining: 0,
          error: 'Too many invalid attempts. The code has been invalidated and a security alert was sent to Telegram.'
        };
      }

      const attemptsRemaining = MAX_INVALID_ATTEMPTS - record.attempts;
      return {
        success: false,
        code: 'INVALID_OTP',
        attemptsRemaining,
        error: `Invalid verification code. ${attemptsRemaining} attempt(s) remaining.`
      };
    }

    // Single-use consumption
    challenges.delete(purpose);
    return {
      success: true,
      chatId: record.chatId
    };
  }

  async function recordFailedCurrentPassword() {
    wrongCurrentPasswordStreak += 1;
    let alertSent = false;
    if (wrongCurrentPasswordStreak >= PASSWORD_FAILURE_ALERT_THRESHOLD) {
      const link = getLinkedTelegramStatus();
      if (link.linked) {
        const res = await dispatchTelegramAlert(
          [
            '*Gym Pro Security Warning*',
            '',
            `${wrongCurrentPasswordStreak} consecutive wrong current-password attempts detected on Owner Password Change.`,
            'Verify nobody unauthorized is trying to change your owner password.'
          ].join('\n'),
          link.chatId
        );
        alertSent = Boolean(res.success);
      }
    }
    return { streak: wrongCurrentPasswordStreak, alertSent };
  }

  function resetFailedCurrentPasswordStreak() {
    wrongCurrentPasswordStreak = 0;
  }

  function hasActiveChallenge(purpose) {
    return challenges.has(purpose);
  }

  return {
    OTP_TTL_MS,
    RESEND_COOLDOWN_MS,
    MAX_INVALID_ATTEMPTS,
    PASSWORD_FAILURE_ALERT_THRESHOLD,
    getLinkedTelegramStatus,
    dispatchTelegramAlert,
    issueOtp,
    verifyOtp,
    recordFailedCurrentPassword,
    resetFailedCurrentPasswordStreak,
    hasActiveChallenge
  };
}

module.exports = {
  createOwnerSecurityOtpService,
  OTP_TTL_MS,
  RESEND_COOLDOWN_MS,
  MAX_INVALID_ATTEMPTS,
  PASSWORD_FAILURE_ALERT_THRESHOLD,
  maskChatId
};
