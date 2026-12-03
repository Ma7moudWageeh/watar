export const settingsApi = {
  getWhatsAppTemplates: (...args) => window.electronAPI.settings.getWhatsAppTemplates(...args),
  saveWhatsAppTemplates: (...args) => window.electronAPI.settings.saveWhatsAppTemplates(...args),
  getReceiptBranding: (...args) => window.electronAPI.settings.getReceiptBranding(...args),
  saveReceiptBranding: (...args) => window.electronAPI.settings.saveReceiptBranding(...args),
  uploadReceiptLogo: (...args) => window.electronAPI.settings.uploadReceiptLogo(...args),
  removeReceiptLogo: (...args) => window.electronAPI.settings.removeReceiptLogo(...args),
};
