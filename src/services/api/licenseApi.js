export const licenseApi = {
  getStatus: (...args) => window.electronAPI.license.getStatus(...args),
  activate: (...args) => window.electronAPI.license.activate(...args),
  heartbeat: (...args) => window.electronAPI.license.heartbeat(...args),
  getOwnerBanner: (...args) => window.electronAPI.license.getOwnerBanner(...args),
  onStatusChanged: (...args) => window.electronAPI.license.onStatusChanged(...args),
};
