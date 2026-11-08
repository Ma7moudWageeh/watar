export const alertsApi = {
  getExpiringSoon: (...args) => window.electronAPI.alerts.getExpiringSoon(...args),
  getExpired: (...args) => window.electronAPI.alerts.getExpired(...args),
  getCounts: (...args) => window.electronAPI.alerts.getCounts(...args),
  getAll: (...args) => window.electronAPI.alerts.getAll(...args),
};
