const { ipcMain } = require('electron');
const db = require('../db');
const { getContainer } = require('../bootstrap/container');

const TEMPLATE_KEYS = [
  'wa_template_birthday',
  'wa_template_expiring',
  'wa_template_expired',
  'wa_template_welcome',
];

// Ensure settings table exists (idempotent)
db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT ''
  );
`);

// Seed template rows with empty strings if they don't exist yet
const insertSetting = db.prepare(
  `INSERT OR IGNORE INTO settings (key, value) VALUES (?, '')`
);
for (const key of TEMPLATE_KEYS) {
  insertSetting.run(key);
}

// ── GET ──────────────────────────────────────────────────────────────────────
ipcMain.handle('settings:getWhatsAppTemplates', () => {
  return getContainer().services.settings.getWhatsAppTemplates();
});

// ── SAVE ─────────────────────────────────────────────────────────────────────
ipcMain.handle('settings:saveWhatsAppTemplates', (_event, templates = {}) => {
  return getContainer().services.settings.saveWhatsAppTemplates(_event, templates);
});
