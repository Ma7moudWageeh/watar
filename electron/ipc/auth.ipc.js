const { ipcMain } = require('electron');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { getContainer } = require('../bootstrap/container');

const SALT_ROUNDS = 12;

function getUserPinHash(user) {
  return user.security_pin || user.master_pin || null;
}

ipcMain.handle('auth:checkOwnerExists', async () => {
  return getContainer().services.auth.checkOwnerExists();
});

ipcMain.handle('auth:setupOwner', async (event, { fullName, username, password, masterPin }) => {
  return getContainer().services.auth.setupOwner({ fullName, username, password, masterPin });
});

ipcMain.handle('auth:login', async (event, { username, password }) => {
  return getContainer().services.auth.login({ username, password });
});

ipcMain.handle('auth:verifyPin', async (event, { pin }) => {
  return getContainer().services.auth.verifyPin({ pin });
});

ipcMain.handle('auth:verifyCredentialsPin', async (event, { username, pin }) => {
  return getContainer().services.auth.verifyCredentialsPin({ username, pin });
});

ipcMain.handle('auth:resetPassword', async (event, { username, newPassword, pin }) => {
  return getContainer().services.auth.resetPassword({ username, newPassword, pin });
});

// Staff Management
ipcMain.handle('auth:getUsers', async () => {
  return getContainer().services.auth.getUsers();
});

ipcMain.handle('auth:createAdmin', async (event, { fullName, username, password, requestingRole }) => {
  return getContainer().services.auth.createAdmin({ fullName, username, password, requestingRole });
});

ipcMain.handle('auth:deleteUser', async (event, { id, requestingRole }) => {
  return getContainer().services.auth.deleteUser({ id, requestingRole });
});
