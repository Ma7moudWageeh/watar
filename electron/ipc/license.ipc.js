'use strict';

const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

ipcMain.handle('license:get-status', async (_event, args = {}) => {
  const role = args && typeof args === 'object' ? (args.role ?? args.userRole) : undefined;
  return getContainer().services.license.getStatus(role);
});

ipcMain.handle('license:activate', async (_event, payload = {}) => {
  return getContainer().services.license.activate(payload);
});

ipcMain.handle('license:heartbeat', async (_event, payload = {}) => {
  return getContainer().services.license.heartbeat(payload);
});

ipcMain.handle('license:get-owner-banner', async (_event, args = {}) => {
  const role = typeof args === 'string'
    ? args
    : (args && typeof args === 'object' ? (args.role ?? args.userRole) : undefined);
  return getContainer().services.license.getOwnerBanner(role);
});

ipcMain.handle('license:get-admin-messages', async (_event, args = {}) => {
  const role = typeof args === 'string'
    ? args
    : (args && typeof args === 'object' ? (args.role ?? args.userRole) : undefined);
  return getContainer().services.license.getAdminMessages(role);
});

ipcMain.handle('license:mark-admin-message-read', async (_event, id) => {
  return getContainer().services.license.markAdminMessageRead(id);
});

ipcMain.handle('license:dismiss-admin-banner', async (_event, id) => {
  return getContainer().services.license.dismissAdminBanner(id);
});
