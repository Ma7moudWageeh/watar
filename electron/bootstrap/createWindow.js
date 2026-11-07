'use strict';

const path = require('path');
const fs = require('fs');
const { BrowserWindow, nativeImage } = require('electron');

function resolveAppIcon() {
  const root = path.join(__dirname, '../..');
  const possiblePaths = [
    path.join(root, 'build/icon.ico'),
    path.join(root, 'public/icon.ico'),
    path.join(process.resourcesPath || '', 'icon.ico'),
    path.join(process.resourcesPath || '', 'build/icon.ico'),
    path.join(root, 'src/assets/icon.ico'),
    path.join(root, 'build/icon.png'),
    path.join(root, 'public/icon.png'),
    path.join(root, 'src/assets/logo.png'),
  ];

  for (const iconPath of possiblePaths) {
    if (fs.existsSync(iconPath)) {
      const img = nativeImage.createFromPath(iconPath);
      if (!img.isEmpty()) {
        return img;
      }
    }
  }
  return undefined;
}

function createWindow(opts, autoUpdaterParam) {
  let isDev;
  let autoUpdater;
  if (typeof opts === 'boolean') {
    isDev = opts;
    autoUpdater = autoUpdaterParam;
  } else {
    opts = opts || {};
    isDev = opts.isDev !== undefined ? opts.isDev : !require('electron').app.isPackaged;
    autoUpdater = opts.autoUpdater !== undefined ? opts.autoUpdater : require('electron-updater').autoUpdater;
  }

  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    title: 'Gym Pro - Management System',
    icon: resolveAppIcon(),
    backgroundColor: '#111111',
    webPreferences: {
      preload: path.join(__dirname, '../preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false, // Allow file:// protocol for local client photos
    },
  });

  if (isDev) {
    // In development, load from the Vite dev server
    win.loadURL('http://localhost:5175');
    win.webContents.openDevTools();
  } else {
    // In production, load from the compiled renderer bundle
    win.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  if (autoUpdater) {
    const { registerUpdaterEvents } = require('./updaterEvents');
    registerUpdaterEvents(autoUpdater, () => win);

    win.webContents.once('did-finish-load', () => {
      if (!isDev || process.env.TEST_UPDATE === 'true') {
        autoUpdater.checkForUpdates().catch((err) => console.log('Update check skipped:', err.message));
      }
    });
  }

  return win;
}

module.exports = { createWindow, resolveAppIcon };
