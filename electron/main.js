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

app.whenReady().then(async () => {
  // Initialize Database Schema
  initSchema();

  // Register IPC Handlers
  const { registerAllIpc } = require('./bootstrap/registerIpc');
  registerAllIpc();

  const { registerGate, runStartupGates } = require('./bootstrap/startupGates');
  const { evaluateLicenseStartupGate } = require('./bootstrap/gates/licenseGate');
  registerGate(evaluateLicenseStartupGate);

  const gate = await runStartupGates();
  if (!gate.ok) { app.quit(); return; }

  createWindow();
  require('./core/events').emit('app:launched');

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

let quitFlushDone = false;
app.on('before-quit', (event) => {
  if (quitFlushDone) return;
  try {
    const svc = require('./bootstrap/container').getContainer()?.services?.license;
    if (!svc || typeof svc.shutdown !== 'function') return;
    event.preventDefault();
    quitFlushDone = true;
    Promise.resolve(svc.shutdown())
      .catch(() => {})
      .finally(() => app.quit());
  } catch {
    quitFlushDone = true;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
