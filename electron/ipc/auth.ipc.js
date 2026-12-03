const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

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

// Owner Password Security (Telegram 2FA OTP)
ipcMain.handle('auth:request-change-password-otp', async (_event, payload = {}) => {
  return getContainer().services.ownerPasswordSecurity.requestChangePasswordOtp(payload);
});

ipcMain.handle('auth:confirm-change-password', async (_event, payload = {}) => {
  return getContainer().services.ownerPasswordSecurity.confirmChangePassword(payload);
});

ipcMain.handle('auth:request-password-reset-otp', async () => {
  return getContainer().services.ownerPasswordSecurity.requestPasswordResetOtp();
});

ipcMain.handle('auth:confirm-password-reset', async (_event, payload = {}) => {
  return getContainer().services.ownerPasswordSecurity.confirmPasswordReset(payload);
});
