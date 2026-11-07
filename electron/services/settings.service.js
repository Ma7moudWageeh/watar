'use strict';
const { withTransaction } = require('../core/db/transaction');

const TEMPLATE_KEYS = [
  'wa_template_birthday',
  'wa_template_expiring',
  'wa_template_expired',
  'wa_template_welcome',
];

function createSettingsService(deps) {
  const { db, repos } = deps;

  async function getWhatsAppTemplates() {
    try {
      const rows = repos.appSettings.getByKeys(TEMPLATE_KEYS);

      const result = Object.fromEntries(TEMPLATE_KEYS.map((k) => [k, '']));
      for (const row of rows) result[row.key] = row.value ?? '';
      return { success: true, ...result };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async function saveWhatsAppTemplates(_eventOrTemplates, maybeTemplates) {
    // In IPC handler, first arg after event is templates.
    // In service method, caller might pass (templates) or (event, templates).
    const templates = (maybeTemplates !== undefined ? maybeTemplates : _eventOrTemplates) || {};
    try {
      withTransaction(db, () => {
        for (const key of TEMPLATE_KEYS) {
          repos.appSettings.setValue(key, typeof templates[key] === 'string' ? templates[key] : '');
        }
      });

      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  return {
    getWhatsAppTemplates,
    saveWhatsAppTemplates
  };
}

module.exports = { createSettingsService, TEMPLATE_KEYS };
