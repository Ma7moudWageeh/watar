'use strict';
const path = require('path');

function getBillAssetPath(fileName, env) {
  let isPackaged = false;
  let resourcesPath = process.resourcesPath;
  let appPath = '';

  try {
    const { app } = require('electron');
    if (app) {
      isPackaged = app.isPackaged;
      appPath = typeof app.getAppPath === 'function' ? app.getAppPath() : '';
    }
  } catch (e) {}

  if (env) {
    if (env.isPackaged !== undefined) isPackaged = env.isPackaged;
    if (env.resourcesPath !== undefined) resourcesPath = env.resourcesPath;
    if (env.appPath !== undefined) appPath = env.appPath;
  }

  if (isPackaged) {
    const base = appPath || (resourcesPath ? path.join(resourcesPath, 'app') : '');
    return path.join(base, 'bill', fileName);
  } else {
    const base = appPath || path.resolve(__dirname, '../../');
    return path.join(base, 'bill', fileName);
  }
}

function getPrintingAssetPath(fileName, env) {
  let isPackaged = false;
  let resourcesPath = process.resourcesPath;
  let appPath = '';

  try {
    const { app } = require('electron');
    if (app) {
      isPackaged = app.isPackaged;
      appPath = typeof app.getAppPath === 'function' ? app.getAppPath() : '';
    }
  } catch {}

  if (env) {
    if (env.isPackaged !== undefined) isPackaged = env.isPackaged;
    if (env.resourcesPath !== undefined) resourcesPath = env.resourcesPath;
    if (env.appPath !== undefined) appPath = env.appPath;
  }

  if (isPackaged) {
    const base = appPath || (resourcesPath ? path.join(resourcesPath, 'app') : '');
    return path.join(base, 'electron', 'printing', 'assets', fileName);
  }
  const base = appPath || path.resolve(__dirname, '../../');
  return path.join(base, 'electron', 'printing', 'assets', fileName);
}

module.exports = { getBillAssetPath, getPrintingAssetPath };
