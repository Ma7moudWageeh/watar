'use strict';

const fs = require('fs');
const path = require('path');

const OFFICIAL_BOT_TOKEN = '8844802967:AAGgJF2dEbynLiiv14xvwGe5-vbG9yFoAe8';
const OFFICIAL_BOT_USERNAME = 'AlphaSupportingBot';

/**
 * Sends a text message to Telegram via the Bot API.
 */
async function sendTelegramMessage({ botToken, chatId, text, parseMode = 'Markdown' }) {
  const effectiveToken = botToken || OFFICIAL_BOT_TOKEN;
  const cleanChatId = chatId ? String(chatId).trim() : '';

  if (!cleanChatId) {
    return { success: false, error: 'Please enter your Account Link Code (Chat ID) first.' };
  }

  const response = await fetch(`https://api.telegram.org/bot${effectiveToken}/sendMessage`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      chat_id: cleanChatId,
      text,
      parse_mode: parseMode
    })
  });

  const result = await response.json();
  if (!result.ok) {
    if (result.error_code === 400 && result.description && result.description.toLowerCase().includes('chat not found')) {
      return {
        success: false,
        error: "Unable to send code: Please open @AlphaSupportingBot on Telegram and tap 'Start' first."
      };
    }
    if (result.error_code === 401) {
      return { success: false, error: 'Invalid Bot Token. Please verify credentials.' };
    }
    return { success: false, error: result.description || 'Failed to dispatch verification code.' };
  }

  return { success: true };
}

/**
 * Sends a backup zip document to Telegram via multipart FormData.
 */
async function sendTelegramDocument({ zipFilePath, botToken, chatId, metadata = {} }) {
  const effectiveToken = botToken || OFFICIAL_BOT_TOKEN;
  const cleanChatId = chatId ? String(chatId).trim() : '';

  if (!cleanChatId) {
    throw new Error('Account Link Code (Chat ID) is required.');
  }
  if (!fs.existsSync(zipFilePath)) {
    throw new Error('Backup archive file not found: ' + zipFilePath);
  }

  const fileStats = fs.statSync(zipFilePath);
  const sizeMB = (fileStats.size / (1024 * 1024)).toFixed(2);
  const fileName = path.basename(zipFilePath);

  const fileBuffer = fs.readFileSync(zipFilePath);
  const blob = new Blob([fileBuffer], { type: 'application/zip' });

  const caption = [
    '🏋️ *Gym Pro - Cloud Backup*',
    `🏢 *System:* Gym Pro Desktop v${metadata.appVersion || '1.0.0'}`,
    `📅 *Timestamp:* ${new Date().toISOString().replace('T', ' ').substring(0, 19)} UTC`,
    `📦 *Archive Size:* ${sizeMB} MB`,
    metadata.totalMembers ? `👥 *Total Active Members:* ${metadata.totalMembers}` : '',
    '🔒 _Encrypted backup containing SQLite database, athlete photos, and configurations._'
  ].filter(Boolean).join('\n');

  const formData = new FormData();
  formData.append('chat_id', cleanChatId);
  formData.append('document', blob, fileName);
  formData.append('caption', caption);
  formData.append('parse_mode', 'Markdown');

  const response = await fetch(`https://api.telegram.org/bot${effectiveToken}/sendDocument`, {
    method: 'POST',
    body: formData
  });

  const result = await response.json();
  if (!result.ok) {
    if (result.error_code === 401) {
      throw new Error('Invalid Bot Token. Please verify credentials.');
    }
    if (result.error_code === 400 && result.description && result.description.toLowerCase().includes('chat not found')) {
      throw new Error("Unable to send backup: Please open @AlphaSupportingBot on Telegram and tap 'Start' first.");
    }
    throw new Error(result.description || 'Failed to dispatch backup archive to Telegram.');
  }

  return { success: true, messageId: result.result?.message_id, sizeMB };
}

/**
 * Verbatim adapter matching baseline sendBackupToTelegram signature
 */
async function sendBackupToTelegram(zipFilePath, botToken, chatId, metadata = {}) {
  return sendTelegramDocument({ zipFilePath, botToken, chatId, metadata });
}

function createTelegramHttp(options = {}) {
  const defaultToken = options.botToken || OFFICIAL_BOT_TOKEN;
  return {
    OFFICIAL_BOT_TOKEN,
    OFFICIAL_BOT_USERNAME,
    sendMessage(params) {
      return sendTelegramMessage({ botToken: defaultToken, ...params });
    },
    sendDocument(params) {
      return sendTelegramDocument({ botToken: defaultToken, ...params });
    },
    sendBackupToTelegram(zipFilePath, botToken, chatId, metadata) {
      return sendBackupToTelegram(zipFilePath, botToken || defaultToken, chatId, metadata);
    }
  };
}

module.exports = {
  OFFICIAL_BOT_TOKEN,
  OFFICIAL_BOT_USERNAME,
  sendTelegramMessage,
  sendTelegramDocument,
  sendBackupToTelegram,
  createTelegramHttp
};
