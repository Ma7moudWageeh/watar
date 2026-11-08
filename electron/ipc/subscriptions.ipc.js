'use strict';

const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

ipcMain.handle('subscriptions:create', async (event, args = {}) => {
  return getContainer().services.subscriptions.create(args);
});

ipcMain.handle('subscriptions:renew', async (event, args = {}) => {
  return getContainer().services.subscriptions.renew(args);
});

ipcMain.handle('subscriptions:freeze', async (event, args = {}) => {
  return getContainer().services.subscriptions.freeze(args);
});

ipcMain.handle('subscriptions:unfreeze', async (event, args = {}) => {
  return getContainer().services.subscriptions.unfreeze(args);
});

ipcMain.handle('subscriptions:checkIn', async (event, args = {}) => {
  return getContainer().services.subscriptions.checkIn(args);
});

ipcMain.handle('checkin:create', async (event, args = {}) => {
  return getContainer().services.subscriptions.createCheckin(args);
});

ipcMain.handle('subscriptions:getHistory', async (event, args = {}) => {
  return getContainer().services.subscriptions.getHistory(args);
});

ipcMain.handle('subscriptions:update', async (event, args = {}) => {
  return getContainer().services.subscriptions.update(args);
});

ipcMain.handle('subscriptions:delete', async (event, args = {}) => {
  return getContainer().services.subscriptions.deleteSubscription(args);
});
