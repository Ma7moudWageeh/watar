export const licenseApi = {
  getStatus: (...args) => window.electronAPI.license.getStatus(...args),
  activate: (...args) => window.electronAPI.license.activate(...args),
  heartbeat: (...args) => window.electronAPI.license.heartbeat(...args),
  getOwnerBanner: (...args) => window.electronAPI.license.getOwnerBanner(...args),
  getAdminMessages: (...args) => window.electronAPI.license.getAdminMessages(...args),
  markAdminMessageRead: (...args) => window.electronAPI.license.markAdminMessageRead(...args),
  dismissAdminBanner: (...args) => window.electronAPI.license.dismissAdminBanner(...args),
  onStatusChanged: (...args) => window.electronAPI.license.onStatusChanged(...args),
  onMessagesUpdated: (...args) => window.electronAPI.license.onMessagesUpdated(...args),
};
