export const subscriptionsApi = {
  create: (...args) => window.electronAPI.subscriptions.create(...args),
  renew: (...args) => window.electronAPI.subscriptions.renew(...args),
  update: (...args) => window.electronAPI.subscriptions.update(...args),
  freeze: (...args) => window.electronAPI.subscriptions.freeze(...args),
  unfreeze: (...args) => window.electronAPI.subscriptions.unfreeze(...args),
  checkIn: (...args) => window.electronAPI.subscriptions.checkIn(...args),
  getHistory: (...args) => window.electronAPI.subscriptions.getHistory(...args),
  delete: (...args) => window.electronAPI.subscriptions.delete(...args),
  void: (...args) => window.electronAPI.subscriptions.void(...args),
};
