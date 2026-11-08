export const packagesApi = {
  getAll: (...args) => window.electronAPI.packages.getAll(...args),
  getById: (...args) => window.electronAPI.packages.getById(...args),
  create: (...args) => window.electronAPI.packages.create(...args),
  update: (...args) => window.electronAPI.packages.update(...args),
  toggleActive: (...args) => window.electronAPI.packages.toggleActive(...args),
  deletePackage: (...args) => window.electronAPI.packages.deletePackage(...args),
  delete: (...args) => window.electronAPI.packages.delete(...args),
};
