// Scenario 11-backup-local: covers local backup creation, auto-backup directory paths, archive info inspection, full zip export/restore, and rollback verification.
'use strict';

module.exports = async function run(h) {
  // 1. Initial state checks
  await h.call('getAutoBackupsList initial', 'backup:getAutoBackupsList');
  await h.call('getBackupPath initial', 'backup:getBackupPath');
  await h.call('openBackupFolder initial', 'backup:openBackupFolder');
  h.tree('initial-tree');

  // 2. Seed a client so backup has data
  await h.call('create seeded client', 'clients:create', {
    name: 'Backup Baseline Member',
    phone: '01099887766',
    weight_kg: 80
  });
  await h.dump('seeded-client');

  // 3. backup:create
  // 3a. Reception unauthorized
  await h.call('backup:create reception denied', 'backup:create', { userRole: 'reception' });

  // 3b. Owner canceled dialog
  await h.call('backup:create owner canceled', 'backup:create', { userRole: 'owner' });

  // 3c. Owner valid creation with queued path
  const manualZip = h.tmpPath('manual_backup.zip');
  h.dialogs({ save: [manualZip] });
  await h.call('backup:create owner valid', 'backup:create', { userRole: 'owner' });
  h.tree('after-create-backup');

  // 4. backup:getBackupInfo
  await h.call('getBackupInfo valid archive', 'backup:getBackupInfo', manualZip);
  await h.call('getBackupInfo missing file', 'backup:getBackupInfo', h.tmpPath('non_existent.zip'));
  await h.call('getBackupInfo empty path', 'backup:getBackupInfo', '');

  // 5. backup:exportFull
  // 5a. Reception unauthorized
  await h.call('backup:exportFull reception denied', 'backup:exportFull', { userRole: 'reception' });

  // 5b. Owner canceled dialog
  await h.call('backup:exportFull owner canceled', 'backup:exportFull', { userRole: 'owner' });

  // 5c. Owner valid export full
  const fullZip = h.tmpPath('full_export.zip');
  h.dialogs({ save: [fullZip] });
  await h.call('backup:exportFull owner valid', 'backup:exportFull', { userRole: 'owner' });
  h.tree('after-export-full');

  // 6. Data mutation before restore
  // Insert a client that should be discarded after restore
  h.sql("INSERT INTO clients (id, name, phone, weight_kg) VALUES (999, 'Ephemeral Client', '01000000999', 70)");
  await h.dump('after-mutation-before-restore');

  // 7. backup:restore
  // 7a. Reception unauthorized
  await h.call('backup:restore reception denied', 'backup:restore', { userRole: 'reception' });

  // 7b. Owner canceled dialog
  await h.call('backup:restore owner canceled', 'backup:restore', { userRole: 'owner' });

  // 7c. Owner valid restore using manual_backup.zip
  h.dialogs({ open: [manualZip] });
  await h.call('backup:restore owner valid', 'backup:restore', { userRole: 'owner' });
  h.tree('after-restore');

  try {
    h.dump('after-restore');
  } catch (e) {
    h.record('dump-error-after-restore', e.message);
  }

  // 8. backup:restoreFull
  // 8a. Reception unauthorized
  await h.call('backup:restoreFull reception denied', 'backup:restoreFull', { userRole: 'reception' });

  // 8b. Owner canceled dialog
  await h.call('backup:restoreFull owner canceled', 'backup:restoreFull', { userRole: 'owner' });

  // 8c. Owner valid restoreFull using full_export.zip
  h.dialogs({ open: [fullZip] });
  await h.call('backup:restoreFull owner valid', 'backup:restoreFull', { userRole: 'owner' });
  h.tree('after-restore-full');

  try {
    h.dump('after-restore-full');
  } catch (e) {
    h.record('dump-error-after-restore-full', e.message);
  }

  // 9. Verify database state
  await h.call('clients:getAll after restore', 'clients:getAll');
};
