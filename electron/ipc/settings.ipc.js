const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

// ── GET ──────────────────────────────────────────────────────────────────────
ipcMain.handle('settings:getWhatsAppTemplates', () => {
  return getContainer().services.settings.getWhatsAppTemplates();
});

// ── SAVE ─────────────────────────────────────────────────────────────────────
ipcMain.handle('settings:saveWhatsAppTemplates', (_event, templates = {}) => {
  return getContainer().services.settings.saveWhatsAppTemplates(_event, templates);
});

// ── RECEIPT BRANDING ─────────────────────────────────────────────────────────
ipcMain.handle('settings:getReceiptBranding', () => {
  return getContainer().services.receiptBranding.getReceiptBranding();
});

ipcMain.handle('settings:saveReceiptBranding', (_event, payload = {}) => {
  return getContainer().services.receiptBranding.saveReceiptBranding(payload);
});

ipcMain.handle('settings:uploadReceiptLogo', (_event, options = {}) => {
  return getContainer().services.receiptBranding.uploadReceiptLogo(options);
});

ipcMain.handle('settings:removeReceiptLogo', () => {
  return getContainer().services.receiptBranding.removeReceiptLogo();
});
