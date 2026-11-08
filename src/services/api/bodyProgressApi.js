export const bodyProgressApi = {
  getByClient: (...args) => window.electronAPI.bodyProgress.getByClient(...args),
  add: (...args) => window.electronAPI.bodyProgress.add(...args),
  delete: (...args) => window.electronAPI.bodyProgress.delete(...args),
};
