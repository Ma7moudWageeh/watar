const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

ipcMain.handle('expenses:getAll', async (event, { timeframe = 'all' } = {}) => {
  return getContainer().services.expenses.getAll({ timeframe });
});

ipcMain.handle('expenses:create', async (event, { title, amount, category, description, notes, expense_date }) => {
  return getContainer().services.expenses.create({ title, amount, category, description, notes, expense_date });
});

ipcMain.handle('expenses:delete', async (event, { id, userRole }) => {
  return getContainer().services.expenses.delete({ id, userRole });
});
