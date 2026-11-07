'use strict';

function registerUpdaterEvents(autoUpdater, getWindow) {
  const getWin = () => (typeof getWindow === 'function' ? getWindow() : getWindow);

  autoUpdater.on('checking-for-update', () => {
    const win = getWin();
    if (win && win.webContents) win.webContents.send('checking-for-update');
  });

  autoUpdater.on('update-available', (info) => {
    const win = getWin();
    if (win && win.webContents) {
      win.webContents.send('update-available', { version: info.version, releaseNotes: info.releaseNotes });
    }
  });

  autoUpdater.on('update-not-available', () => {
    const win = getWin();
    if (win && win.webContents) win.webContents.send('update-not-available');
  });

  autoUpdater.on('download-progress', (progressObj) => {
    const win = getWin();
    if (win && win.webContents) {
      win.webContents.send('download-progress', { percent: progressObj.percent });
    }
  });

  autoUpdater.on('update-downloaded', () => {
    const win = getWin();
    if (win && win.webContents) win.webContents.send('update-downloaded');
  });

  autoUpdater.on('error', (err) => {
    const win = getWin();
    if (win && win.webContents) {
      win.webContents.send('update-error', err.message);
    }
  });
}

module.exports = { registerUpdaterEvents };
