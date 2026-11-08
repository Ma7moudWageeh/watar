const { ipcMain } = require('electron');
const db = require('../db');
const { getContainer } = require('../bootstrap/container');

ipcMain.handle('packages:getAll', async () => {
  return getContainer().services.packages.getAll();
});

ipcMain.handle('packages:getById', async (event, { id }) => {
  return getContainer().services.packages.getById({ id });
});

ipcMain.handle('packages:create', async (event, { title, duration_days, default_price, description, userRole }) => {
  return getContainer().services.packages.create({ title, duration_days, default_price, description, userRole });
});

ipcMain.handle('packages:update', async (event, { id, title, duration_days, default_price, description, userRole }) => {
  return getContainer().services.packages.update({ id, title, duration_days, default_price, description, userRole });
});

ipcMain.handle('packages:toggleActive', async (event, { id, userRole }) => {
  return getContainer().services.packages.toggleActive({ id, userRole });
});

ipcMain.handle('packages:delete', async (event, packageId) => {
  return getContainer().services.packages.delete(packageId);
});

