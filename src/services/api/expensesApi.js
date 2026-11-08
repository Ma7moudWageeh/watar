export const expensesApi = {
  getAll: (...args) => window.electronAPI.expenses.getAll(...args),
  create: (...args) => window.electronAPI.expenses.create(...args),
  delete: (...args) => window.electronAPI.expenses.delete(...args),
};
