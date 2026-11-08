'use strict';

const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

ipcMain.handle('clients:getAll', async (event, args = {}) => {
  return getContainer().services.clients.getAll(args);
});

ipcMain.handle('clients:getStats', async () => {
  return getContainer().services.clients.getStats();
});

ipcMain.handle('clients:getById', async (event, args) => {
  return getContainer().services.clients.getById(args);
});

ipcMain.handle('clients:getPayments', async (event, args) => {
  return getContainer().services.clients.getPayments(args);
});

ipcMain.handle('clients:create', async (event, data = {}) => {
  return getContainer().services.clients.create(data);
});

ipcMain.handle('clients:update', async (event, clientData) => {
  return getContainer().services.clients.update(clientData);
});

ipcMain.handle('clients:delete', async (event, args = {}) => {
  return getContainer().services.clients.deleteClient(args);
});

ipcMain.handle('clients:uploadPhoto', async (event, args) => {
  return getContainer().services.clients.uploadPhoto(args);
});

ipcMain.handle('clients:deletePhoto', async (event, clientId) => {
  return getContainer().services.clients.deletePhoto(clientId);
});

ipcMain.handle('clients:removePhoto', async (event, args) => {
  return getContainer().services.clients.removePhoto(args);
});

ipcMain.handle('clients:getTodayBirthdays', async () => {
  return getContainer().services.clients.getTodayBirthdays();
});

ipcMain.handle('clients:settleDebt', async (event, args) => {
  return getContainer().services.clients.settleDebt(args);
});
