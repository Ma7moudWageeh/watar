const { ipcMain } = require('electron');
const db = require('../db');
const { getContainer } = require('../bootstrap/container');

function getLocalDateStr(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().split('T')[0];
}

ipcMain.handle('subscriptions:create', async (event, args = {}) => {
  return getContainer().services.subscriptions.create(args);
});

ipcMain.handle('subscriptions:renew', async (event, args = {}) => {
  return getContainer().services.subscriptions.renew(args);
});

ipcMain.handle('subscriptions:freeze', async (event, args = {}) => {
  return getContainer().services.subscriptions.freeze(args);
});

function daysBetween(fromDateStr, toDateStr) {
  const from = new Date(fromDateStr + 'T00:00:00');
  const to = new Date(toDateStr + 'T00:00:00');
  const diff = Math.floor((to - from) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
}

function applyUnfreeze(sub) {
  return db.unfreezeSubscriptionRecord(db, sub, new Date().toISOString().split('T')[0]);
}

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
