export const notificationsApi = {
  getTodayBirthdays: (...args) => window.electronAPI.notifications.getTodayBirthdays(...args),
  getAll: (...args) => window.electronAPI.notifications.getAll(...args),
};
