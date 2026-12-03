const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

// Background scheduler: enforces 24-hour cycle and retries pending syncs
getContainer().services.backupScheduler.start();

// ══════════════════════════════════════════════════════════════════════════════
// IPC HANDLERS
// ══════════════════════════════════════════════════════════════════════════════

ipcMain.handle('backup:exportFull', async (event, args = {}) => {
  return getContainer().services.zipBackup.exportFull(args);
});

ipcMain.handle('backup:restoreFull', async (event, args = {}) => {
  return getContainer().services.zipBackup.restoreFull(args);
});

// Backward-compatible aliases
ipcMain.handle('backup:create', async (event, args = {}) => {
  return getContainer().services.zipBackup.create(args);
});

ipcMain.handle('backup:restore', async (event, args = {}) => {
  return getContainer().services.zipBackup.restore(args);
});

ipcMain.handle('backup:getAutoBackupsList', async () => {
  return getContainer().services.backupPaths.getAutoBackupsList();
});

ipcMain.handle('backup:getBackupPath', async () => {
  return getContainer().services.backupPaths.getBackupPath();
});

ipcMain.handle('backup:openBackupFolder', async () => {
  return getContainer().services.backupPaths.openBackupFolder();
});

ipcMain.handle('backup:retryPendingSync', async () => {
  return getContainer().services.telegramQueue.retryPendingSync();
});

ipcMain.handle('backup:getBackupInfo', async (_event, filePath) => {
  return getContainer().services.zipBackup.getBackupInfo(filePath);
});

// ──────────────────────────────────────────────────────────────────────────────
// TELEGRAM CLOUD SYNC IPC HANDLERS
// ──────────────────────────────────────────────────────────────────────────────

ipcMain.handle('backup:getTelegramConfig', async () => {
  return getContainer().services.telegramConfig.getTelegramConfig();
});

ipcMain.handle('backup:saveTelegramConfig', async (_event, config = {}) => {
  return getContainer().services.telegramConfig.saveTelegramConfig(config);
});

ipcMain.handle('backup:sendVerificationCode', async (_event, chatId) => {
  return getContainer().services.telegramConfig.sendVerificationCode(chatId);
});

ipcMain.handle('backup:confirmVerificationCode', async (_event, inputCode) => {
  return getContainer().services.telegramConfig.confirmVerificationCode(inputCode);
});

ipcMain.handle('backup:disconnectTelegram', async () => {
  return getContainer().services.telegramConfig.disconnectTelegram();
});

ipcMain.handle('backup:request-telegram-disconnect-otp', async () => {
  return getContainer().services.telegramConfig.requestTelegramDisconnectOtp();
});

ipcMain.handle('backup:confirm-telegram-disconnect', async (_event, payload = {}) => {
  return getContainer().services.telegramConfig.confirmTelegramDisconnect(payload);
});

ipcMain.handle('backup:testTelegram', async (_event, data = {}) => {
  return getContainer().services.telegramConfig.testTelegram(data);
});

ipcMain.handle('system:openExternal', async (_event, url) => {
  try {
    if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
      await getContainer().platform.openExternal(url);
      return { success: true };
    }
    return { success: false, error: 'Invalid URL format' };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('backup:exportClientsCsv', async (event, data = {}) => {
  return getContainer().services.exportCsv.exportClientsCsv(data);
});

ipcMain.handle('backup:exportFinancialsCsv', async (event, data = {}) => {
  return getContainer().services.exportCsv.exportFinancialsCsv(data);
});

ipcMain.handle('backup:exportJson', async (event, data = {}) => {
  return getContainer().services.jsonData.exportJson(data);
});

ipcMain.handle('backup:importJson', async (event, data = {}) => {
  return getContainer().services.jsonData.importJson(data);
});

ipcMain.handle('backup:factoryReset', async (event, data = {}) => {
  return getContainer().services.factoryReset.factoryReset(data);
});
