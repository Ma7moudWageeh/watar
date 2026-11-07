const { ipcMain } = require('electron');
const db = require('../db');
const { getContainer } = require('../bootstrap/container');

ipcMain.handle('bodyProgress:getByClient', async (event, { client_id }) => {
  return getContainer().services.bodyProgress.getByClient({ client_id });
});

ipcMain.handle('bodyProgress:add', async (event, { client_id, weight_kg, notes, recorded_at }) => {
  return getContainer().services.bodyProgress.add({ client_id, weight_kg, notes, recorded_at });
});

ipcMain.handle('bodyProgress:delete', async (event, { id }) => {
  return getContainer().services.bodyProgress.delete({ id });
});
