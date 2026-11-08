'use strict';

const fs = require('fs');
const path = require('path');
const { getUserDataDir } = require('../../core/paths');

function getAutoBackupsDir(userDataDir) {
  const userData = userDataDir || getUserDataDir();
  return path.join(userData, 'auto_backups');
}

function ensureAutoBackupsDir(userDataDir) {
  const autoBackupsDir = getAutoBackupsDir(userDataDir);
  if (!fs.existsSync(autoBackupsDir)) {
    fs.mkdirSync(autoBackupsDir, { recursive: true });
  }
  return autoBackupsDir;
}

function getAutoBackupFileName(date) {
  const dateStr = typeof date === 'string'
    ? date
    : (date ? date.toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
  return `auto_backup_${dateStr}.zip`;
}

function getTempStagingPath(userDataDir, timestamp) {
  const userData = userDataDir || getUserDataDir();
  const ts = timestamp || Date.now();
  return path.join(userData, `temp_staging_${ts}`);
}

function getPreRestoreBackupPath(userDataDir, timestamp) {
  const userData = userDataDir || getUserDataDir();
  const ts = timestamp || Date.now();
  return path.join(userData, `pre_restore_backup_${ts}`);
}

function getAutoBackupsList(userDataDir) {
  try {
    const autoBackupsDir = getAutoBackupsDir(userDataDir);
    if (!fs.existsSync(autoBackupsDir)) {
      return { success: true, latestBackup: null, backups: [] };
    }

    const files = fs.readdirSync(autoBackupsDir)
      .filter((f) => f.endsWith('.zip'))
      .map((f) => {
        const fullPath = path.join(autoBackupsDir, f);
        const stats = fs.statSync(fullPath);
        return {
          fileName: f,
          fullPath,
          sizeMB: (stats.size / (1024 * 1024)).toFixed(2),
          createdAt: stats.mtime.toISOString(),
          date: stats.mtime.toISOString().split('T')[0],
          time: stats.mtime.toLocaleTimeString()
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
      success: true,
      latestBackup: files.length > 0 ? files[0] : null,
      backups: files
    };
  } catch (err) {
    return { success: false, error: err.message, latestBackup: null, backups: [] };
  }
}

function getBackupPath(userDataDir) {
  try {
    const autoBackupsDir = ensureAutoBackupsDir(userDataDir);
    return { success: true, path: autoBackupsDir };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

async function openBackupFolder(userDataDir, platform) {
  try {
    const autoBackupsDir = ensureAutoBackupsDir(userDataDir);
    if (!platform || typeof platform.openPath !== 'function') {
      throw new Error('Platform openPath not available');
    }
    const openErr = await platform.openPath(autoBackupsDir);
    if (openErr) {
      return { success: false, error: openErr };
    }
    return { success: true, path: autoBackupsDir };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

function createBackupPaths({ userDataDir, platform } = {}) {
  const resolveUserData = () => userDataDir || getUserDataDir();
  return {
    getAutoBackupsDir() {
      return getAutoBackupsDir(resolveUserData());
    },
    ensureAutoBackupsDir() {
      return ensureAutoBackupsDir(resolveUserData());
    },
    getAutoBackupFileName(date) {
      return getAutoBackupFileName(date);
    },
    getTempStagingPath(timestamp) {
      return getTempStagingPath(resolveUserData(), timestamp);
    },
    getPreRestoreBackupPath(timestamp) {
      return getPreRestoreBackupPath(resolveUserData(), timestamp);
    },
    getAutoBackupsList() {
      return getAutoBackupsList(resolveUserData());
    },
    getBackupPath() {
      return getBackupPath(resolveUserData());
    },
    openBackupFolder() {
      return openBackupFolder(resolveUserData(), platform);
    }
  };
}

module.exports = {
  getAutoBackupsDir,
  ensureAutoBackupsDir,
  getAutoBackupFileName,
  getTempStagingPath,
  getPreRestoreBackupPath,
  getAutoBackupsList,
  getBackupPath,
  openBackupFolder,
  createBackupPaths
};
