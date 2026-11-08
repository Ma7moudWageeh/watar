const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

ipcMain.handle('alerts:getExpiringSoon', async () => {
  return getContainer().services.alerts.getExpiringSoon();
});

ipcMain.handle('alerts:getExpired', async (event, { days = 30 } = {}) => {
  return getContainer().services.alerts.getExpired({ days });
});

ipcMain.handle('alerts:getCounts', async () => {
  return getContainer().services.alerts.getCounts();
});

ipcMain.handle('alerts:getAll', async () => {
  return getContainer().services.alerts.getAll();
});

ipcMain.handle('notifications:getAll', async () => {
  return getContainer().services.alerts.notificationsGetAll();
});

ipcMain.handle('notifications:getTodayBirthdays', async () => {
  return getContainer().services.alerts.notificationsGetTodayBirthdays();
});
