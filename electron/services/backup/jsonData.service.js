'use strict';

const fs = require('fs');

/**
 * Service managing JSON export and transactional import of system tables.
 */
function createJsonDataService({
  repos = {},
  platform
} = {}) {
  async function exportJson(params = {}) {
    try {
      const { userRole } = (params && typeof params === 'object') ? params : {};
      if (userRole !== 'owner') {
        return { error: 'Unauthorized: Only owners can export JSON data.' };
      }

      const today = new Date().toISOString().split('T')[0];

      if (!platform || typeof platform.showSaveDialog !== 'function') {
        throw new Error('Platform showSaveDialog not available');
      }

      const { canceled, filePath } = await platform.showSaveDialog({
        title: 'Export Data (JSON)',
        defaultPath: `gym-pro-export-${today}.json`,
        filters: [{ name: 'JSON File', extensions: ['json'] }]
      });

      if (canceled || !filePath) return { canceled: true };

      const allData = repos.backupData && typeof repos.backupData.exportAllData === 'function'
        ? repos.backupData.exportAllData()
        : {
          packages: [],
          clients: [],
          subscriptions: [],
          payments: [],
          expenses: [],
          body_progress: [],
          users: []
        };

      const payload = {
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        ...allData
      };

      fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
      return { success: true, filePath };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function importJson(params = {}) {
    try {
      const { userRole } = (params && typeof params === 'object') ? params : {};
      if (userRole !== 'owner') {
        return { error: 'Unauthorized: Only owners can import JSON data.' };
      }

      if (!platform || typeof platform.showOpenDialog !== 'function') {
        throw new Error('Platform showOpenDialog not available');
      }

      const { canceled, filePaths } = await platform.showOpenDialog({
        title: 'Import Data (JSON)',
        properties: ['openFile'],
        filters: [{ name: 'JSON File', extensions: ['json'] }]
      });

      if (canceled || !filePaths || filePaths.length === 0) return { canceled: true };

      let data;
      try {
        data = JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
      } catch (e) {
        return { error: 'Invalid JSON file.' };
      }

      if (!data || typeof data !== 'object') {
        return { error: 'Invalid export format.' };
      }
      if (data.schemaVersion !== 1) {
        return { error: `Unsupported schema version: ${data.schemaVersion || 'unknown'}` };
      }

      let counts = {
        packages: 0,
        clients: 0,
        subscriptions: 0,
        payments: 0,
        expenses: 0,
        body_progress: 0
      };

      if (repos.backupData && typeof repos.backupData.importAllData === 'function') {
        const res = repos.backupData.importAllData(data);
        if (res && res.counts) {
          counts = res.counts;
        }
      }

      return { success: true, counts, message: 'JSON data imported successfully.' };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    exportJson,
    importJson
  };
}

module.exports = {
  createJsonDataService
};
