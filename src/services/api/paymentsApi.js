export const paymentsApi = {
  getAll: (...args) => window.electronAPI.payments.getAll(...args),
  getByClient: (...args) => window.electronAPI.payments.getByClient(...args),
};
