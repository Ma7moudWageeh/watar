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
