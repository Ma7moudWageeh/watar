export const clientsApi = {
  getAll: (...args) => window.electronAPI.clients.getAll(...args),
  getStats: (...args) => window.electronAPI.clients.getStats(...args),
  getById: (...args) => window.electronAPI.clients.getById(...args),
  getPayments: (...args) => window.electronAPI.clients.getPayments(...args),
  create: (...args) => window.electronAPI.clients.create(...args),
  update: (...args) => window.electronAPI.clients.update(...args),
  delete: (...args) => window.electronAPI.clients.delete(...args),
  uploadPhoto: (...args) => window.electronAPI.clients.uploadPhoto(...args),
  removePhoto: (...args) => window.electronAPI.clients.removePhoto(...args),
  deletePhoto: (...args) => window.electronAPI.clients.deletePhoto(...args),
  getTodayBirthdays: (...args) => window.electronAPI.clients.getTodayBirthdays(...args),
  settleDebt: (...args) => window.electronAPI.clients.settleDebt(...args),
};
