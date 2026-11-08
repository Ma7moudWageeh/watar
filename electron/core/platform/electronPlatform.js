'use strict';

const { app, dialog, shell } = require('electron');

/**
 * Creates an Electron platform adapter forwarding calls to Electron's dialog,
 * shell, and app APIs.
 */
function createElectronPlatform() {
  return {
    showSaveDialog(...args) {
      return dialog.showSaveDialog(...args);
    },
    showOpenDialog(...args) {
      return dialog.showOpenDialog(...args);
    },
    showMessageBox(...args) {
      return dialog.showMessageBox(...args);
    },
    openExternal(...args) {
      return shell.openExternal(...args);
    },
    openPath(...args) {
      return shell.openPath(...args);
    },
    getPath(...args) {
      return app.getPath(...args);
    },
    getVersion() {
      return app.getVersion();
    },
    relaunch(...args) {
      return app.relaunch(...args);
    },
    exit(code = 0) {
      return app.exit(code);
    },
    quit() {
      return app.quit();
    }
  };
}

module.exports = {
  createElectronPlatform
};
