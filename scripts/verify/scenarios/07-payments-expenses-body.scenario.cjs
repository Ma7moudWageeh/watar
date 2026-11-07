// Scenario 07-payments-expenses-body: covers payments queries and timeframe filters, expenses CRUD and role checks, and body progress tracking and client weight updates.
'use strict';

module.exports = async function run(h) {
  // 1. Initial queries on empty state
  await h.call('payments:getAll initial', 'payments:getAll');
  await h.call('expenses:getAll initial', 'expenses:getAll');
  await h.dump('initial-state');

  // 2. Seed clients and transactions/payments for payments tests
  const c1Res = await h.call('create client c1', 'clients:create', {
    name: 'Karim Zaki',
    phone: '01055551111',
    weight_kg: 85
  });
  const c1 = (c1Res && c1Res.value && c1Res.value.id) ? c1Res.value.id : 1;

  const c2Res = await h.call('create client c2', 'clients:create', {
    name: 'Nour Samir',
    phone: '01055552222',
    weight_kg: 68
  });
  const c2 = (c2Res && c2Res.value && c2Res.value.id) ? c2Res.value.id : 2;

  // Create subscriptions that generate payments
  // Sub 1: client 1, partial payment (due debt)
  const s1Res = await h.call('create sub c1 partial', 'subscriptions:create', {
    client_id: c1,
    package_id: 1,
    start_date: h.day(0),
    paid_amount: 100
  });
  const s1 = (s1Res && s1Res.value && s1Res.value.subscription_id) ? s1Res.value.subscription_id : 1;
  h.sql("UPDATE payments SET paid_at = ? WHERE subscription_id = ?", [h.day(0) + ' 10:00:00', s1]);

  // Debt settlement for client 1
  await h.call('settle debt c1', 'clients:settleDebt', {
    clientId: c1,
    amount: 50,
    notes: 'Partial settlement payment'
  });
  h.sql("UPDATE payments SET paid_at = ? WHERE type = 'debt_settlement' AND client_id = ?", [h.day(0) + ' 11:00:00', c1]);

  // Sub 2: client 2, full payment, stamped 3 days ago (this week)
  const s2Res = await h.call('create sub c2 full', 'subscriptions:create', {
    client_id: c2,
    package_id: 2,
    start_date: h.day(-3),
    paid_amount: 500
  });
  const s2 = (s2Res && s2Res.value && s2Res.value.subscription_id) ? s2Res.value.subscription_id : 2;
  h.sql("UPDATE payments SET paid_at = ? WHERE subscription_id = ?", [h.day(-3) + ' 10:00:00', s2]);

  // Additional payment via h.sql stamped 20 days ago (older)
  h.sql(
    "INSERT INTO payments (client_id, subscription_id, amount, type, note, paid_at) VALUES (?, ?, ?, 'subscription', ?, ?)",
    [c1, s1, 150, 'Historical sub payment', h.day(-20) + ' 09:00:00']
  );

  await h.dump('after-payments-seed');

  // 3. payments queries
  await h.call('payments:getAll all', 'payments:getAll', { timeframe: 'all' });
  await h.call('payments:getAll today', 'payments:getAll', { timeframe: 'today' });
  await h.call('payments:getAll week', 'payments:getAll', { timeframe: 'week' });
  await h.call('payments:getAll month', 'payments:getAll', { timeframe: 'month' });
  await h.call('payments:getAll default', 'payments:getAll');

  await h.call('payments:getByClient c1', 'payments:getByClient', { client_id: c1 });
  await h.call('payments:getByClient c2', 'payments:getByClient', { client_id: c2 });
  await h.call('payments:getByClient missing', 'payments:getByClient', { client_id: 9999 });

  // 4. expenses tests
  // 4a. Create expenses across different dates
  const e1Res = await h.call('create expense today', 'expenses:create', {
    title: 'Electricity Bill',
    amount: 600,
    category: 'Utilities',
    notes: 'Monthly power consumption',
    expense_date: h.day(0)
  });
  const e1 = (e1Res && e1Res.value && e1Res.value.id) ? e1Res.value.id : 1;

  const e2Res = await h.call('create expense week', 'expenses:create', {
    title: 'Cleaning Detergents',
    amount: 150,
    category: 'Supplies',
    description: 'Floor and machine cleaners',
    expense_date: h.day(-3)
  });
  const e2 = (e2Res && e2Res.value && e2Res.value.id) ? e2Res.value.id : 2;

  await h.call('create expense month', 'expenses:create', {
    title: 'Water Bill',
    amount: 180,
    category: 'Utilities',
    expense_date: h.day(-12)
  });

  await h.call('create expense old', 'expenses:create', {
    title: 'Treadmill Belt Replacement',
    amount: 1200,
    category: 'Maintenance',
    expense_date: h.day(-45)
  });

  // 4b. Negative amount expense
  await h.call('create expense negative', 'expenses:create', {
    title: 'Supplier Refund Adjustment',
    amount: -100,
    category: 'Refund',
    expense_date: h.day(0)
  });

  // 4c. Invalid expense (fails NOT NULL constraint)
  await h.call('create expense invalid null title', 'expenses:create', {
    title: null,
    amount: 200,
    expense_date: h.day(0)
  });

  await h.dump('after-expenses-create');

  // 4d. expenses:getAll with timeframes
  await h.call('expenses:getAll all', 'expenses:getAll', { timeframe: 'all' });
  await h.call('expenses:getAll today', 'expenses:getAll', { timeframe: 'today' });
  await h.call('expenses:getAll week', 'expenses:getAll', { timeframe: 'week' });
  await h.call('expenses:getAll month', 'expenses:getAll', { timeframe: 'month' });
  await h.call('expenses:getAll default', 'expenses:getAll');

  // 4e. expenses:delete
  // Reception unauthorized
  await h.call('expenses:delete reception denied', 'expenses:delete', {
    id: e1,
    userRole: 'reception'
  });

  // Missing userRole (denied)
  await h.call('expenses:delete no role denied', 'expenses:delete', {
    id: e1
  });

  // Owner valid delete
  await h.call('expenses:delete owner valid', 'expenses:delete', {
    id: e1,
    userRole: 'owner'
  });

  // Delete non-existent expense
  await h.call('expenses:delete non-existent', 'expenses:delete', {
    id: 9999,
    userRole: 'owner'
  });

  await h.dump('after-expenses-delete');

  // 5. bodyProgress tests
  // 5a. Initial getByClient
  await h.call('bodyProgress:getByClient c1 initial', 'bodyProgress:getByClient', { client_id: c1 });

  // 5b. Add entries for c1
  const bp1Res = await h.call('bodyProgress:add c1 entry 1', 'bodyProgress:add', {
    client_id: c1,
    weight_kg: 84.2,
    notes: 'Initial weigh-in after week 1',
    recorded_at: h.day(-7) + ' 09:00:00'
  });
  const bp1 = (bp1Res && bp1Res.value && bp1Res.value.id) ? bp1Res.value.id : 1;

  // Confirm client weight_kg updated to 84.2
  await h.call('clients:getById c1 after bp1', 'clients:getById', { id: c1 });

  await h.call('bodyProgress:add c1 entry 2', 'bodyProgress:add', {
    client_id: c1,
    weight_kg: 82.5,
    notes: 'Mid-month check, dropped 1.7kg',
    recorded_at: h.day(0) + ' 09:00:00'
  });

  // Confirm client weight_kg updated to 82.5
  await h.call('clients:getById c1 after bp2', 'clients:getById', { id: c1 });

  // 5c. Invalid bodyProgress add (null client_id)
  await h.call('bodyProgress:add invalid null client', 'bodyProgress:add', {
    client_id: null,
    weight_kg: 80.0
  });

  // 5d. getByClient queries
  await h.call('bodyProgress:getByClient c1 populated', 'bodyProgress:getByClient', { client_id: c1 });
  await h.call('bodyProgress:getByClient c2 empty', 'bodyProgress:getByClient', { client_id: c2 });
  await h.call('bodyProgress:getByClient missing', 'bodyProgress:getByClient', { client_id: 9999 });

  // 5e. delete entry
  await h.call('bodyProgress:delete valid', 'bodyProgress:delete', { id: bp1 });
  await h.call('bodyProgress:delete missing', 'bodyProgress:delete', { id: 9999 });

  await h.call('bodyProgress:getByClient c1 after delete', 'bodyProgress:getByClient', { client_id: c1 });
  await h.dump('final-payments-expenses-body');
};
