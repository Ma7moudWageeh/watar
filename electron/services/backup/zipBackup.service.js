'use strict';

const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const { getUserDataDir } = require('../../core/paths');
const { verifyDatabaseIntegrity: defaultVerifyIntegrity } = require('../../core/dbVerification');
const { canManageBackups } = require('../../domain/permissions');

/**
 * Service orchestrating zip-based backup archives, restore, and manifest metadata.
 */
function createZipBackupService({
  db,
  repos = {},
  platform,
  userDataDir,
  verifyDatabaseIntegrity = defaultVerifyIntegrity
} = {}) {
  const resolveUserData = () => userDataDir || (platform && platform.getPath ? platform.getPath('userData') : getUserDataDir());

  async function createBackupArchive(targetZipPath) {
    if (db && typeof db.pragma === 'function') {
      try {
        db.pragma('wal_checkpoint(FULL)');
      } catch (e) {
        console.warn('[backup] WAL checkpoint warning:', e.message);
      }
    }

    const userData = resolveUserData();
    const tempStaging = path.join(userData, `temp_staging_${Date.now()}`);
    if (!fs.existsSync(tempStaging)) {
      fs.mkdirSync(tempStaging, { recursive: true });
    }

    try {
      const stagingDbPath = path.join(tempStaging, 'watar.db');
      if (db && typeof db.backup === 'function') {
        await db.backup(stagingDbPath);
      } else {
        const watarDb = path.join(userData, 'watar.db');
        const legacyDb = path.join(userData, 'gym-pro.db');
        const liveDb = fs.existsSync(watarDb) ? watarDb : legacyDb;
        if (fs.existsSync(liveDb)) {
          fs.copyFileSync(liveDb, stagingDbPath);
        }
      }

      const stagingPhotos = path.join(tempStaging, 'photos');
      fs.mkdirSync(stagingPhotos, { recursive: true });

      const photoDirs = [
        path.join(userData, 'client-photos'),
        path.join(userData, 'photos')
      ];

      let photosCount = 0;
      for (const pDir of photoDirs) {
        if (fs.existsSync(pDir)) {
          const files = fs.readdirSync(pDir);
          for (const f of files) {
            const src = path.join(pDir, f);
            const dest = path.join(stagingPhotos, f);
            if (fs.existsSync(src) && fs.statSync(src).isFile()) {
              try {
                fs.copyFileSync(src, dest);
                photosCount++;
              } catch (copyErr) {}
            }
          }
        }
      }

      let totalMembers = 0;
      if (repos.backupData && typeof repos.backupData.countClients === 'function') {
        totalMembers = repos.backupData.countClients();
      }

      let allSettings = {};
      if (repos.backupData && typeof repos.backupData.getAllSettings === 'function') {
        allSettings = repos.backupData.getAllSettings();
      }

      const brandingDir = path.join(userData, 'branding');
      const stagingBranding = path.join(tempStaging, 'branding');
      let brandingFilesCount = 0;
      if (fs.existsSync(brandingDir)) {
        for (const f of fs.readdirSync(brandingDir)) {
          const src = path.join(brandingDir, f);
          if (fs.existsSync(src) && fs.statSync(src).isFile()) {
            if (!fs.existsSync(stagingBranding)) {
              fs.mkdirSync(stagingBranding, { recursive: true });
            }
            try {
              fs.copyFileSync(src, path.join(stagingBranding, f));
              brandingFilesCount++;
            } catch (copyErr) {}
          }
        }
      }

      const appVersion = (platform && platform.getVersion && platform.getVersion()) || '1.0.15';
      const manifest = {
        app: 'WATAR',
        version: appVersion,
        createdAt: new Date().toISOString(),
        timestamp: Date.now(),
        totalMembers,
        photosCount,
        brandingFilesCount,
        settings: allSettings
      };

      fs.writeFileSync(path.join(tempStaging, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

      const zip = new AdmZip();
      if (fs.existsSync(stagingDbPath)) {
        zip.addLocalFile(stagingDbPath);
      }
      if (fs.existsSync(stagingPhotos)) {
        zip.addLocalFolder(stagingPhotos, 'photos');
      }
      if (brandingFilesCount > 0 && fs.existsSync(stagingBranding)) {
        zip.addLocalFolder(stagingBranding, 'branding');
      }
      zip.addLocalFile(path.join(tempStaging, 'manifest.json'));

      const targetDir = path.dirname(targetZipPath);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      zip.writeZip(targetZipPath);

      const stats = fs.statSync(targetZipPath);
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

      return {
        success: true,
        filePath: targetZipPath,
        fileName: path.basename(targetZipPath),
        sizeMB,
        totalMembers,
        photosCount
      };
    } finally {
      try {
        if (fs.existsSync(tempStaging)) {
          fs.rmSync(tempStaging, { recursive: true, force: true });
        }
      } catch (e) {}
    }
  }

  async function restoreBackupArchive(zipFilePath) {
    if (!fs.existsSync(zipFilePath)) {
      throw new Error('Selected backup archive does not exist.');
    }

    const userData = resolveUserData();
    const tempVerify = path.join(userData, `temp_restore_verify_${Date.now()}`);
    const preRestoreBackup = path.join(userData, 'pre_restore_backup');

    try {
      if (fs.existsSync(preRestoreBackup)) {
        fs.rmSync(preRestoreBackup, { recursive: true, force: true });
      }
      fs.mkdirSync(preRestoreBackup, { recursive: true });

      if (db && typeof db.pragma === 'function') {
        try { db.pragma('wal_checkpoint(FULL)'); } catch (e) {}
      }

      const liveDbPath = path.join(userData, 'watar.db');
      if (fs.existsSync(liveDbPath)) {
        fs.copyFileSync(liveDbPath, path.join(preRestoreBackup, 'watar.db'));
      }

      const livePhotos = path.join(userData, 'client-photos');
      if (fs.existsSync(livePhotos)) {
        const backupPhotos = path.join(preRestoreBackup, 'photos');
        fs.mkdirSync(backupPhotos, { recursive: true });
        for (const f of fs.readdirSync(livePhotos)) {
          const src = path.join(livePhotos, f);
          if (fs.statSync(src).isFile()) {
            fs.copyFileSync(src, path.join(backupPhotos, f));
          }
        }
      }

      const liveBranding = path.join(userData, 'branding');
      if (fs.existsSync(liveBranding)) {
        const backupBranding = path.join(preRestoreBackup, 'branding');
        fs.mkdirSync(backupBranding, { recursive: true });
        for (const f of fs.readdirSync(liveBranding)) {
          const src = path.join(liveBranding, f);
          if (fs.statSync(src).isFile()) {
            fs.copyFileSync(src, path.join(backupBranding, f));
          }
        }
      }
    } catch (safetyErr) {
      console.warn('[backup:restore] Safety snapshot warning:', safetyErr.message);
    }

    fs.mkdirSync(tempVerify, { recursive: true });
    const zip = new AdmZip(zipFilePath);
    zip.extractAllTo(tempVerify, true);

    let candidateDb = path.join(tempVerify, 'watar.db');
    if (!fs.existsSync(candidateDb)) {
      candidateDb = path.join(tempVerify, 'gym-pro.db');
    }
    if (!fs.existsSync(candidateDb)) {
      candidateDb = path.join(tempVerify, 'alpha-gym.db');
    }
    if (!fs.existsSync(candidateDb)) {
      candidateDb = path.join(tempVerify, 'alpha_gym.db');
    }
    if (!fs.existsSync(candidateDb)) {
      const allFiles = fs.readdirSync(tempVerify);
      const dbMatch = allFiles.find((f) => f.endsWith('.db') || f.endsWith('.sqlite'));
      if (dbMatch) {
        candidateDb = path.join(tempVerify, dbMatch);
      }
    }

    if (!fs.existsSync(candidateDb)) {
      throw new Error('No valid SQLite database file found inside the backup archive.');
    }

    const isOk = verifyDatabaseIntegrity(candidateDb);
    if (!isOk) {
      throw new Error('Database inside the backup is corrupted or failed SQLite integrity check.');
    }

    if (db && typeof db.close === 'function') {
      try {
        db.close();
      } catch (e) {
        console.warn('[backup:restore] Warning closing active DB:', e.message);
      }
    }

    const liveDbPath = path.join(userData, 'watar.db');
    fs.copyFileSync(candidateDb, liveDbPath);

    const walPath = path.join(userData, 'watar.db-wal');
    const shmPath = path.join(userData, 'watar.db-shm');
    try { if (fs.existsSync(walPath)) fs.unlinkSync(walPath); } catch (e) {}
    try { if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath); } catch (e) {}

    const unpackedPhotos = path.join(tempVerify, 'photos');
    const targetPhotosDirs = [
      path.join(userData, 'client-photos'),
      path.join(userData, 'photos')
    ];

    if (fs.existsSync(unpackedPhotos)) {
      for (const targetDir of targetPhotosDirs) {
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }
        const files = fs.readdirSync(unpackedPhotos);
        for (const f of files) {
          const src = path.join(unpackedPhotos, f);
          if (fs.statSync(src).isFile()) {
            fs.copyFileSync(src, path.join(targetDir, f));
          }
        }
      }
    }

    const unpackedBranding = path.join(tempVerify, 'branding');
    const targetBrandingDir = path.join(userData, 'branding');
    if (fs.existsSync(unpackedBranding)) {
      if (!fs.existsSync(targetBrandingDir)) {
        fs.mkdirSync(targetBrandingDir, { recursive: true });
      } else {
        for (const oldFile of fs.readdirSync(targetBrandingDir)) {
          const oldPath = path.join(targetBrandingDir, oldFile);
          try {
            if (fs.statSync(oldPath).isFile()) fs.unlinkSync(oldPath);
          } catch (e) {}
        }
      }
      for (const f of fs.readdirSync(unpackedBranding)) {
        const src = path.join(unpackedBranding, f);
        if (fs.statSync(src).isFile()) {
          fs.copyFileSync(src, path.join(targetBrandingDir, f));
        }
      }
    }

    try {
      fs.rmSync(tempVerify, { recursive: true, force: true });
    } catch (e) {}

    setTimeout(() => {
      if (platform && typeof platform.relaunch === 'function') platform.relaunch();
      if (platform && typeof platform.exit === 'function') platform.exit(0);
    }, 1000);

    return { success: true, message: 'Database and assets restored successfully. Relaunching application...' };
  }

  async function exportFull(args = {}) {
    try {
      const { userRole } = (args && typeof args === 'object') ? args : {};
      if (userRole && !canManageBackups(userRole)) {
        return { error: 'Unauthorized: Only owners can export full backups.' };
      }

      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      const timeStr = `${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
      const defaultFilename = `AlphaGym_Backup_${dateStr}_${timeStr}.zip`;

      if (!platform || typeof platform.showSaveDialog !== 'function') {
        throw new Error('Platform showSaveDialog not available');
      }

      const { canceled, filePath } = await platform.showSaveDialog({
        title: 'Export Full System Backup Package',
        defaultPath: defaultFilename,
        filters: [{ name: 'Zip Archives (*.zip)', extensions: ['zip'] }]
      });

      if (canceled || !filePath) return { canceled: true };

      const result = await createBackupArchive(filePath);
      return result;
    } catch (err) {
      console.error('[backup:exportFull] Error:', err);
      return { error: err.message };
    }
  }

  async function restoreFull(args = {}) {
    try {
      const { userRole, filePath } = (args && typeof args === 'object') ? args : {};
      if (userRole && !canManageBackups(userRole)) {
        return { error: 'Unauthorized: Only owners can restore backups.' };
      }

      let targetPath = filePath;
      if (!targetPath) {
        if (!platform || typeof platform.showOpenDialog !== 'function') {
          throw new Error('Platform showOpenDialog not available');
        }
        const { canceled, filePaths } = await platform.showOpenDialog({
          title: 'Select Full Backup Package to Restore',
          properties: ['openFile'],
          filters: [{ name: 'Backup Archives (*.zip, *.agbackup)', extensions: ['zip', 'agbackup'] }]
        });

        if (canceled || !filePaths || filePaths.length === 0) return { canceled: true };
        targetPath = filePaths[0];
      }

      const result = await restoreBackupArchive(targetPath);
      return result;
    } catch (err) {
      console.error('[backup:restoreFull] Error:', err);
      return { error: err.message };
    }
  }

  async function create(args = {}) {
    try {
      const { userRole } = (args && typeof args === 'object') ? args : {};
      if (userRole && !canManageBackups(userRole)) {
        return { error: 'Unauthorized: Only owners can create backups.' };
      }

      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      const timeStr = `${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
      const defaultFilename = `AlphaGym_Backup_${dateStr}_${timeStr}.zip`;

      if (!platform || typeof platform.showSaveDialog !== 'function') {
        throw new Error('Platform showSaveDialog not available');
      }

      const { canceled, filePath } = await platform.showSaveDialog({
        title: 'Save Full Backup',
        defaultPath: defaultFilename,
        filters: [{ name: 'Zip Archives (*.zip)', extensions: ['zip'] }]
      });

      if (canceled || !filePath) return { canceled: true };
      return await createBackupArchive(filePath);
    } catch (err) {
      return { error: err.message };
    }
  }

  async function restore(args = {}) {
    try {
      const { userRole, filePath } = (args && typeof args === 'object') ? args : {};
      if (userRole && !canManageBackups(userRole)) {
        return { error: 'Unauthorized: Only owners can restore backups.' };
      }

      let targetPath = filePath;
      if (!targetPath) {
        if (!platform || typeof platform.showOpenDialog !== 'function') {
          throw new Error('Platform showOpenDialog not available');
        }
        const { canceled, filePaths } = await platform.showOpenDialog({
          title: 'Select Backup to Restore',
          properties: ['openFile'],
          filters: [{ name: 'Backup Archives (*.zip, *.agbackup, *.db)', extensions: ['zip', 'agbackup', 'db', 'sqlite'] }]
        });
        if (canceled || !filePaths || filePaths.length === 0) return { canceled: true };
        targetPath = filePaths[0];
      }

      if (targetPath.endsWith('.zip') || targetPath.endsWith('.agbackup')) {
        return await restoreBackupArchive(targetPath);
      }

      // Legacy SQLite file restore
      const userData = resolveUserData();
      const dbPath = path.join(userData, 'watar.db');
      if (db && typeof db.pragma === 'function') {
        try { db.pragma('wal_checkpoint(TRUNCATE)'); } catch (e) {}
      }
      if (db && typeof db.close === 'function') {
        try { db.close(); } catch (e) {}
      }
      fs.copyFileSync(targetPath, dbPath);
      setTimeout(() => {
        if (platform && typeof platform.relaunch === 'function') platform.relaunch();
        if (platform && typeof platform.exit === 'function') platform.exit(0);
      }, 1000);
      return { success: true, message: 'Database restored successfully. Relaunching application...' };
    } catch (err) {
      return { error: err.message };
    }
  }

  function getBackupInfo(filePath) {
    try {
      if (!filePath || !fs.existsSync(filePath)) {
        return { error: 'File not found.' };
      }
      const zip = new AdmZip(filePath);
      const manifestEntry = zip.getEntry('manifest.json');
      if (manifestEntry) {
        const manifest = JSON.parse(manifestEntry.getData().toString('utf8'));
        return { success: true, manifest };
      }
      return { success: true, manifest: null };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    createBackupArchive,
    restoreBackupArchive,
    exportFull,
    restoreFull,
    create,
    restore,
    getBackupInfo
  };
}

module.exports = {
  createZipBackupService
};
