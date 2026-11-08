export const settingsApi = {
  getWhatsAppTemplates: (...args) => window.electronAPI.settings.getWhatsAppTemplates(...args),
  saveWhatsAppTemplates: (...args) => window.electronAPI.settings.saveWhatsAppTemplates(...args),
};
