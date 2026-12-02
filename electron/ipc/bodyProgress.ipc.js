const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

ipcMain.handle('bodyProgress:getByClient', async (event, { client_id }) => {
  return getContainer().services.bodyProgress.getByClient({ client_id });
});

ipcMain.handle('bodyProgress:add', async (event, payload = {}) => {
  const { client_id, weight_kg, notes, recorded_at, logged_at } = payload || {};
  return getContainer().services.bodyProgress.add({
    client_id,
    weight_kg,
    notes,
    recorded_at: recorded_at || logged_at
  });
});

ipcMain.handle('bodyProgress:delete', async (event, { id }) => {
  return getContainer().services.bodyProgress.delete({ id });
});
