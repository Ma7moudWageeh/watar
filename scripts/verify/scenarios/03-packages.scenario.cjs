// Scenario 03-packages: covers packages CRUD, role gates, active toggles, and deletion safety checks.
module.exports = async function run(h) {
  // 1. Initial getAll and getById
  await h.call('packages:getAll initial', 'packages:getAll');
  await h.call('packages:getById existing id 1', 'packages:getById', { id: 1 });
  await h.call('packages:getById missing id 999', 'packages:getById', { id: 999 });
  await h.dump('initial-packages');

  // 2. Create operations
  // 2a. Owner valid create
  const createdRes = await h.call('packages:create valid owner', 'packages:create', {
    title: '6 Months Plan',
    duration_days: 180,
    default_price: 900,
    description: 'Half-year membership',
    userRole: 'owner'
  });
  const newPkgId = (createdRes && createdRes.value && createdRes.value.id) ? createdRes.value.id : 4;

  // 2b. Reception unauthorized create
  await h.call('packages:create unauthorized reception', 'packages:create', {
    title: 'Reception Plan',
    duration_days: 30,
    default_price: 150,
    description: 'Should fail',
    userRole: 'reception'
  });

  // 2c. Invalid price (null violates NOT NULL)
  await h.call('packages:create invalid null price', 'packages:create', {
    title: 'Invalid Price Plan',
    duration_days: 30,
    default_price: null,
    description: 'Should fail due to null price',
    userRole: 'owner'
  });

  // 2d. Empty title (null violates NOT NULL)
  await h.call('packages:create invalid null title', 'packages:create', {
    title: null,
    duration_days: 30,
    default_price: 100,
    description: 'Should fail due to null title',
    userRole: 'owner'
  });

  // 2e. Empty string title
  await h.call('packages:create empty string title', 'packages:create', {
    title: '',
    duration_days: 15,
    default_price: 80,
    description: 'Empty string title',
    userRole: 'owner'
  });

  await h.call('packages:getAll after creates', 'packages:getAll');
  await h.dump('after-creates');

  // 3. Update operations
  // 3a. Owner valid update
  await h.call('packages:update valid owner', 'packages:update', {
    id: 1,
    title: '1 Month Standard',
    duration_days: 30,
    default_price: 220,
    description: 'Standard monthly plan',
    userRole: 'owner'
  });

  // 3b. Reception unauthorized update
  await h.call('packages:update unauthorized reception', 'packages:update', {
    id: 1,
    title: 'Hacked Title',
    duration_days: 30,
    default_price: 10,
    description: 'Hacked',
    userRole: 'reception'
  });

  // 3c. Missing id update
  await h.call('packages:update missing id', 'packages:update', {
    id: 9999,
    title: 'Non-existent Plan',
    duration_days: 30,
    default_price: 100,
    description: 'No such row',
    userRole: 'owner'
  });

  await h.call('packages:getAll after updates', 'packages:getAll');
  await h.dump('after-updates');

  // 4. Toggle active operations
  // 4a. Owner toggle package 1 to inactive
  await h.call('packages:toggleActive toggle 1 to inactive', 'packages:toggleActive', { id: 1, userRole: 'owner' });

  // 4b. Owner toggle package 1 back to active
  await h.call('packages:toggleActive toggle 1 back to active', 'packages:toggleActive', { id: 1, userRole: 'owner' });

  // 4c. Reception unauthorized toggle
  await h.call('packages:toggleActive unauthorized reception', 'packages:toggleActive', { id: 1, userRole: 'reception' });

  // 4d. Missing id toggle
  await h.call('packages:toggleActive missing id', 'packages:toggleActive', { id: 9999, userRole: 'owner' });

  await h.dump('after-toggles');

  // 5. Delete operations
  // 5a. Reception unauthorized delete
  await h.call('packages:delete unauthorized reception', 'packages:delete', { id: 2, userRole: 'reception' });

  // 5b. Package referenced by active/existing subscription cannot be deleted
  // Seed a client and subscription referencing package 2 via h.sql
  h.sql(
    "INSERT INTO clients (id, name, phone, weight_kg, status) VALUES (1, 'Ali Hassan', '01011112222', 75, 'active')"
  );
  h.sql(
    "INSERT INTO subscriptions (id, client_id, package_id, start_date, end_date, price, paid_amount) VALUES (1, 1, 2, '2026-01-01', '2026-04-01', 500, 500)"
  );

  // Attempt delete package 2 linked to subscription
  await h.call('packages:delete linked to subscription', 'packages:delete', { id: 2, userRole: 'owner' });

  // 5c. Owner deletes unlinked package (the one created in step 2a)
  await h.call('packages:delete unlinked package', 'packages:delete', { id: newPkgId, userRole: 'owner' });

  // 5d. Owner deletes non-existent package
  await h.call('packages:delete missing id', 'packages:delete', { id: 9999, userRole: 'owner' });

  // 5e. Test delete with direct scalar id (no userRole object)
  // Package 3 is unlinked
  await h.call('packages:delete scalar id 3', 'packages:delete', 3);

  // Final check
  await h.call('packages:getAll final', 'packages:getAll');
  await h.dump('final-packages');
};
