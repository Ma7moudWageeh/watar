'use strict';

const fs = require('fs');

/**
 * Escapes a single field value for RFC 4180 / Excel CSV compatibility.
 */
function formatCsvField(str) {
  if (str === null || str === undefined) return '""';
  const stringified = String(str).replace(/"/g, '""');
  return `"${stringified}"`;
}

/**
 * Service managing CSV data export for clients and financial records.
 */
function createExportCsvService({
  repos = {},
  platform
} = {}) {
  async function exportClientsCsv(params = {}) {
    try {
      const { userRole } = (params && typeof params === 'object') ? params : {};
      if (userRole !== 'owner') {
        return { error: 'Unauthorized: Only owners can export data.' };
      }

      const today = new Date().toISOString().split('T')[0];
      const defaultFilename = `clients-export-${today}.csv`;

      if (!platform || typeof platform.showSaveDialog !== 'function') {
        throw new Error('Platform showSaveDialog not available');
      }

      const { canceled, filePath } = await platform.showSaveDialog({
        title: 'Export Clients to CSV',
        defaultPath: defaultFilename,
        filters: [{ name: 'CSV File', extensions: ['csv'] }]
      });

      if (canceled || !filePath) return { canceled: true };

      const clients = repos.backupData && typeof repos.backupData.getClientsForCsvExport === 'function'
        ? repos.backupData.getClientsForCsvExport()
        : [];

      const headers = [
        'Client Code', 'Full Name', 'Phone', 'Emergency Contact',
        'National ID', 'Gender', 'Date of Birth', 'Weight (kg)',
        'Status', 'Package', 'Expiry Date', 'Registered At'
      ];
      const rows = [headers.join(',')];

      for (const c of clients) {
        const row = [
          formatCsvField(c.client_code),
          formatCsvField(c.name),
          formatCsvField(c.phone),
          formatCsvField(c.emergency_contact),
          formatCsvField(c.national_id),
          formatCsvField(c.gender),
          formatCsvField(c.date_of_birth),
          formatCsvField(c.weight_kg),
          formatCsvField(c.status || 'Inactive'),
          formatCsvField(c.active_package || '-'),
          formatCsvField(c.expiry_date || '-'),
          formatCsvField(c.registered_at)
        ];
        rows.push(row.join(','));
      }

      fs.writeFileSync(filePath, rows.join('\n'), 'utf8');

      return { success: true, filePath };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function exportFinancialsCsv(params = {}) {
    try {
      const { userRole } = (params && typeof params === 'object') ? params : {};
      if (userRole !== 'owner') {
        return { error: 'Unauthorized: Only owners can export data.' };
      }

      const today = new Date().toISOString().split('T')[0];
      const defaultFilename = `financials-export-${today}.csv`;

      if (!platform || typeof platform.showSaveDialog !== 'function') {
        throw new Error('Platform showSaveDialog not available');
      }

      const { canceled, filePath } = await platform.showSaveDialog({
        title: 'Export Financial Ledger to CSV',
        defaultPath: defaultFilename,
        filters: [{ name: 'CSV File', extensions: ['csv'] }]
      });

      if (canceled || !filePath) return { canceled: true };

      const payments = repos.backupData && typeof repos.backupData.getPaymentsForCsvExport === 'function'
        ? repos.backupData.getPaymentsForCsvExport()
        : [];

      const expenses = repos.backupData && typeof repos.backupData.getExpensesForCsvExport === 'function'
        ? repos.backupData.getExpensesForCsvExport()
        : [];

      const allRecords = [...payments, ...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

      const headers = [
        'Record Type', 'Date', 'Party / Client', 'Ref Code',
        'Category / Package', 'Description', 'Amount ($)'
      ];
      const rows = [headers.join(',')];

      for (const r of allRecords) {
        const row = [
          formatCsvField(r.record_type),
          formatCsvField(r.date),
          formatCsvField(r.party_name),
          formatCsvField(r.ref_code),
          formatCsvField(r.category_or_package),
          formatCsvField(r.description),
          formatCsvField(r.amount)
        ];
        rows.push(row.join(','));
      }

      fs.writeFileSync(filePath, rows.join('\n'), 'utf8');

      return { success: true, filePath };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    formatCsvField,
    exportClientsCsv,
    exportFinancialsCsv
  };
}

module.exports = {
  formatCsvField,
  createExportCsvService
};
