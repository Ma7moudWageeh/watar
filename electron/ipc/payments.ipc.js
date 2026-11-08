const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

ipcMain.handle('payments:getAll', async (event, { timeframe = 'all' } = {}) => {
  return getContainer().services.payments.getAll({ timeframe });
});

ipcMain.handle('payments:getByClient', async (event, { client_id }) => {
  return getContainer().services.payments.getByClient({ client_id });
});
