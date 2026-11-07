// Scenario 13-backup-data-io: covers system URL opening, CSV exports, JSON export/import data transformations, and factory reset.
'use strict';

module.exports = async function run(h) {
  // 1. system:openExternal
  await h.call('system:openExternal https', 'system:openExternal', 'https://gympro.app/help');
  await h.call('system:openExternal http', 'system:openExternal', 'http://example.com');
  await h.call('system:openExternal invalid scheme', 'system:openExternal', 'file:///etc/passwd');
  await h.call('system:openExternal null', 'system:openExternal', null);
  await h.call('system:openExternal number', 'system:openExternal', 12345);

  // 2. Seed data for CSV and JSON exports
  const cRes = await h.call('create client for data-io', 'clients:create', {
    name: 'Tarek Zaid',
    phone: '01033334444',
    national_id: '29501011234567',
    gender: 'MALE',
    date_of_birth: '1995-01-01',
    weight_kg: 82,
    client_code: 'IO-001'
  });
  const clientId = (cRes && cRes.value && cRes.value.id) ? cRes.value.id : 1;

  const sRes = await h.call('create sub for data-io', 'subscriptions:create', {
    client_id: clientId,
    package_id: 1,
    start_date: h.day(0),
    paid_amount: 200
  });
  const subId = (sRes && sRes.value && sRes.value.subscription_id) ? sRes.value.subscription_id : 1;
  h.sql("UPDATE payments SET paid_at = ? WHERE subscription_id = ?", [h.day(0) + ' 10:00:00', subId]);

  await h.call('create expense for data-io', 'expenses:create', {
    title: 'Sanitizer Spray',
    amount: 120,
    category: 'Supplies',
    notes: 'Hygiene supplies',
    expense_date: h.day(0)
  });

  await h.dump('seeded-data-io');

  // 3. backup:exportClientsCsv
  // 3a. Reception unauthorized
  await h.call('exportClientsCsv reception denied', 'backup:exportClientsCsv', { userRole: 'reception' });

  // 3b. Owner canceled dialog
  await h.call('exportClientsCsv owner canceled', 'backup:exportClientsCsv', { userRole: 'owner' });

  // 3c. Owner valid export
  const clientsCsvPath = h.tmpPath('clients.csv');
  h.dialogs({ save: [clientsCsvPath] });
  await h.call('exportClientsCsv owner valid', 'backup:exportClientsCsv', { userRole: 'owner' });
  h.record('clients-csv-content', h.readText(clientsCsvPath));

  // 4. backup:exportFinancialsCsv
  // 4a. Reception unauthorized
  await h.call('exportFinancialsCsv reception denied', 'backup:exportFinancialsCsv', { userRole: 'reception' });

  // 4b. Owner canceled dialog
  await h.call('exportFinancialsCsv owner canceled', 'backup:exportFinancialsCsv', { userRole: 'owner' });

  // 4c. Owner valid export
  const financialsCsvPath = h.tmpPath('financials.csv');
  h.dialogs({ save: [financialsCsvPath] });
  await h.call('exportFinancialsCsv owner valid', 'backup:exportFinancialsCsv', { userRole: 'owner' });
  h.record('financials-csv-content', h.readText(financialsCsvPath));

  // 5. backup:exportJson
  // 5a. Reception unauthorized
  await h.call('exportJson reception denied', 'backup:exportJson', { userRole: 'reception' });

  // 5b. Owner canceled dialog
  await h.call('exportJson owner canceled', 'backup:exportJson', { userRole: 'owner' });

  // 5c. Owner valid export
  const exportJsonPath = h.tmpPath('export.json');
  h.dialogs({ save: [exportJsonPath] });
  await h.call('exportJson owner valid', 'backup:exportJson', { userRole: 'owner' });

  const exportedRaw = h.readText(exportJsonPath);
  const parsedExport = JSON.parse(exportedRaw);

  // 6. backup:importJson
  // 6a. Reception unauthorized
  await h.call('importJson reception denied', 'backup:importJson', { userRole: 'reception' });

  // 6b. Owner canceled dialog
  await h.call('importJson owner canceled', 'backup:importJson', { userRole: 'owner' });

  // 6c. Malformed JSON file
  const malformedPath = h.tmpFile('malformed.json', '{ invalid: json content');
  h.dialogs({ open: [malformedPath] });
  await h.call('importJson malformed json', 'backup:importJson', { userRole: 'owner' });

  // 6d. Unsupported schema version
  const badSchemaPath = h.tmpFile('bad_schema.json', JSON.stringify({ schemaVersion: 99, clients: [] }));
  h.dialogs({ open: [badSchemaPath] });
  await h.call('importJson bad schema', 'backup:importJson', { userRole: 'owner' });

  // 6e. Valid modified re-import (modify client name in payload)
  parsedExport.clients[0].name = 'Tarek Zaid Updated via Import';
  const modifiedJsonPath = h.tmpFile('modified_export.json', JSON.stringify(parsedExport, null, 2));
  h.dialogs({ open: [modifiedJsonPath] });
  await h.call('importJson valid modified import', 'backup:importJson', { userRole: 'owner' });

  // Verify client updated
  await h.call('clients:getById after import', 'clients:getById', { id: clientId });
  await h.dump('after-json-import');

  // 7. backup:factoryReset
  // 7a. Reception unauthorized
  await h.call('factoryReset reception denied', 'backup:factoryReset', {
    userRole: 'reception',
    confirmationPhrase: 'DELETE ALL DATA'
  });

  // 7b. Owner wrong confirmation phrase
  await h.call('factoryReset wrong phrase', 'backup:factoryReset', {
    userRole: 'owner',
    confirmationPhrase: 'WRONG PHRASE'
  });

  // 7c. Owner valid factoryReset
  await h.call('factoryReset owner valid', 'backup:factoryReset', {
    userRole: 'owner',
    confirmationPhrase: 'DELETE ALL DATA'
  });

  // Verify reset state
  await h.call('clients:getAll after reset', 'clients:getAll');
  await h.call('packages:getAll after reset', 'packages:getAll');
  try {
    h.dump('after-factory-reset');
  } catch (e) {
    h.record('dump-error-after-factory-reset', e.message);
  }
};
