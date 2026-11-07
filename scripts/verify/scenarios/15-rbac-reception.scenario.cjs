// Scenario 15-rbac-reception: comprehensive RBAC matrix verifying strict denial for reception across all 18 owner-only channels and full access for owner.
'use strict';

module.exports = async function run(h) {
  // 1. Setup owner account
  await h.call('setup owner account', 'auth:setupOwner', {
    fullName: 'Master Owner',
    username: 'owner',
    password: 'Password123!',
    masterPin: '1234'
  });

  // 2. Create staff user (reception)
  const staffRes = await h.call('create staff user as owner', 'auth:createAdmin', {
    fullName: 'Reception Staff',
    username: 'receptionist',
    password: 'Password123!',
    requestingRole: 'owner'
  });
  const staffId = (staffRes && staffRes.value && staffRes.value.id) ? staffRes.value.id : 2;

  // 3. Seed domain entities
  const pkgRes = await h.call('create package as owner', 'packages:create', {
    title: 'RBAC Test Package',
    duration_days: 30,
    default_price: 250,
    userRole: 'owner'
  });
  const pkgId = (pkgRes && pkgRes.value && pkgRes.value.id) ? pkgRes.value.id : 4;

  const clientRes = await h.call('create client as owner', 'clients:create', {
    name: 'RBAC Target Client',
    phone: '01011119999',
    weight_kg: 75
  });
  const clientId = (clientRes && clientRes.value && clientRes.value.id) ? clientRes.value.id : 1;

  const subRes = await h.call('create sub as owner', 'subscriptions:create', {
    client_id: clientId,
    package_id: 1,
    start_date: h.day(0),
    paid_amount: 200
  });
  const subId = (subRes && subRes.value && subRes.value.subscription_id) ? subRes.value.subscription_id : 1;

  const expRes = await h.call('create expense as owner', 'expenses:create', {
    title: 'RBAC Cleaning Fee',
    amount: 150,
    category: 'Maintenance',
    expense_date: h.day(0)
  });
  const expId = (expRes && expRes.value && expRes.value.id) ? expRes.value.id : 1;

  await h.dump('seeded-rbac-entities');

  // 4. Test 18 owner-only channels as RECEPTION (all must be denied)
  // 1. auth:createAdmin
  await h.call('reception denied: auth:createAdmin', 'auth:createAdmin', {
    fullName: 'Hacker',
    username: 'hacker',
    password: 'Password123!',
    requestingRole: 'reception'
  });

  // 2. auth:deleteUser
  await h.call('reception denied: auth:deleteUser', 'auth:deleteUser', {
    id: staffId,
    requestingRole: 'reception'
  });

  // 3. subscriptions:delete
  await h.call('reception denied: subscriptions:delete', 'subscriptions:delete', {
    id: subId,
    userRole: 'reception'
  });

  // 4. clients:delete
  await h.call('reception denied: clients:delete', 'clients:delete', {
    clientId: clientId,
    userRole: 'reception'
  });

  // 5. expenses:delete
  await h.call('reception denied: expenses:delete', 'expenses:delete', {
    id: expId,
    userRole: 'reception'
  });

  // 6. packages:create
  await h.call('reception denied: packages:create', 'packages:create', {
    title: 'Unauthorized Plan',
    duration_days: 30,
    default_price: 100,
    userRole: 'reception'
  });

  // 7. packages:update
  await h.call('reception denied: packages:update', 'packages:update', {
    id: pkgId,
    title: 'Hacked Package',
    userRole: 'reception'
  });

  // 8. packages:toggleActive
  await h.call('reception denied: packages:toggleActive', 'packages:toggleActive', {
    id: pkgId,
    userRole: 'reception'
  });

  // 9. packages:delete
  await h.call('reception denied: packages:delete', 'packages:delete', {
    id: pkgId,
    userRole: 'reception'
  });

  // 10. backup:exportFull
  await h.call('reception denied: backup:exportFull', 'backup:exportFull', { userRole: 'reception' });

  // 11. backup:restoreFull
  await h.call('reception denied: backup:restoreFull', 'backup:restoreFull', { userRole: 'reception' });

  // 12. backup:create
  await h.call('reception denied: backup:create', 'backup:create', { userRole: 'reception' });

  // 13. backup:restore
  await h.call('reception denied: backup:restore', 'backup:restore', { userRole: 'reception' });

  // 14. backup:exportClientsCsv
  await h.call('reception denied: backup:exportClientsCsv', 'backup:exportClientsCsv', { userRole: 'reception' });

  // 15. backup:exportFinancialsCsv
  await h.call('reception denied: backup:exportFinancialsCsv', 'backup:exportFinancialsCsv', { userRole: 'reception' });

  // 16. backup:exportJson
  await h.call('reception denied: backup:exportJson', 'backup:exportJson', { userRole: 'reception' });

  // 17. backup:importJson
  await h.call('reception denied: backup:importJson', 'backup:importJson', { userRole: 'reception' });

  // 18. backup:factoryReset
  await h.call('reception denied: backup:factoryReset', 'backup:factoryReset', {
    userRole: 'reception',
    confirmationPhrase: 'DELETE ALL DATA'
  });

  await h.dump('after-reception-denials');

  // 5. Test non-owner channels as RECEPTION (all must be allowed)
  await h.call('reception allowed: clients:getAll', 'clients:getAll', {});
  await h.call('reception allowed: clients:getById', 'clients:getById', { id: clientId });
  await h.call('reception allowed: clients:create', 'clients:create', {
    name: 'Staff Created Client',
    phone: '01055556666',
    weight_kg: 80
  });
  await h.call('reception allowed: subscriptions:create', 'subscriptions:create', {
    client_id: clientId,
    package_id: 1,
    start_date: h.day(0),
    paid_amount: 200
  });
  await h.call('reception allowed: expenses:create', 'expenses:create', {
    title: 'Water bottles',
    amount: 50,
    expense_date: h.day(0)
  });
  await h.call('reception allowed: expenses:getAll', 'expenses:getAll');
  await h.call('reception allowed: packages:getAll', 'packages:getAll');
  await h.call('reception allowed: alerts:getCounts', 'alerts:getCounts');

  // 6. Test the 18 owner-only channels as OWNER (all allowed)
  // Packages operations as owner
  await h.call('owner allowed: packages:update', 'packages:update', {
    id: pkgId,
    title: 'RBAC Package Updated by Owner',
    duration_days: 30,
    default_price: 260,
    userRole: 'owner'
  });
  await h.call('owner allowed: packages:toggleActive', 'packages:toggleActive', {
    id: pkgId,
    userRole: 'owner'
  });
  await h.call('owner allowed: packages:delete', 'packages:delete', {
    id: pkgId,
    userRole: 'owner'
  });

  // Deletions as owner
  await h.call('owner allowed: subscriptions:delete', 'subscriptions:delete', {
    id: subId,
    userRole: 'owner'
  });
  await h.call('owner allowed: expenses:delete', 'expenses:delete', {
    id: expId,
    userRole: 'owner'
  });
  await h.call('owner allowed: clients:delete', 'clients:delete', {
    clientId: clientId,
    userRole: 'owner'
  });

  // Backup dialog calls as owner (canceled)
  await h.call('owner allowed: backup:exportFull', 'backup:exportFull', { userRole: 'owner' });
  await h.call('owner allowed: backup:restoreFull', 'backup:restoreFull', { userRole: 'owner' });
  await h.call('owner allowed: backup:create', 'backup:create', { userRole: 'owner' });
  await h.call('owner allowed: backup:restore', 'backup:restore', { userRole: 'owner' });
  await h.call('owner allowed: backup:exportClientsCsv', 'backup:exportClientsCsv', { userRole: 'owner' });
  await h.call('owner allowed: backup:exportFinancialsCsv', 'backup:exportFinancialsCsv', { userRole: 'owner' });
  await h.call('owner allowed: backup:exportJson', 'backup:exportJson', { userRole: 'owner' });
  await h.call('owner allowed: backup:importJson', 'backup:importJson', { userRole: 'owner' });

  // User management as owner
  await h.call('owner allowed: auth:deleteUser', 'auth:deleteUser', {
    id: staffId,
    requestingRole: 'owner'
  });

  // Factory reset as owner (last)
  await h.call('owner allowed: backup:factoryReset', 'backup:factoryReset', {
    userRole: 'owner',
    confirmationPhrase: 'DELETE ALL DATA'
  });

  await h.dump('final-rbac-verified');
};
