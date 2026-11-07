const { app, BrowserWindow, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');

autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;

if (process.env.NODE_ENV === 'development' || process.env.TEST_UPDATE === 'true') {
  autoUpdater.forceDevUpdateConfig = true;
  autoUpdater.setFeedURL({
    provider: 'generic',
    url: 'http://localhost:8080/'
  });
}

// Determine if we are running in development mode.
// In dev, ELECTRON_START_URL is set by our `dev` npm script via wait-on.
const isDev = !app.isPackaged;

const { createWindow } = require('./bootstrap/createWindow');

const { initSchema } = require('./schema');

app.whenReady().then(() => {
  // Initialize Database Schema
  initSchema();

  // Register IPC Handlers
  require('./ipc/auth.ipc');
  require('./ipc/packages.ipc');
  require('./ipc/clients.ipc');
  require('./ipc/subscriptions.ipc');
  require('./ipc/payments.ipc');
  require('./ipc/bodyProgress.ipc');
  require('./ipc/expenses.ipc');
  require('./ipc/alerts.ipc');
  require('./ipc/reports.ipc');
  require('./ipc/backup.ipc');
  require('./ipc/print.ipc');
  require('./ipc/updater.ipc');
  require('./ipc/shell.ipc');
  require('./ipc/settings.ipc');

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
