// Scenario 05-subscriptions-money: covers subscription creation matrix, financial calculations, renewals, updates, check-ins, and deletions.
'use strict';

module.exports = async function run(h) {
  // 1. Seed 5 clients
  const c1Res = await h.call('create client c1', 'clients:create', {
    name: 'Ali Hassan',
    phone: '01011110001',
    weight_kg: 75
  });
  const c1 = (c1Res && c1Res.value && c1Res.value.id) ? c1Res.value.id : 1;

  const c2Res = await h.call('create client c2', 'clients:create', {
    name: 'Omar Tarek',
    phone: '01011110002',
    weight_kg: 80
  });
  const c2 = (c2Res && c2Res.value && c2Res.value.id) ? c2Res.value.id : 2;

  const c3Res = await h.call('create client c3', 'clients:create', {
    name: 'Mona Adel',
    phone: '01011110003',
    weight_kg: 65
  });
  const c3 = (c3Res && c3Res.value && c3Res.value.id) ? c3Res.value.id : 3;

  const c4Res = await h.call('create client c4', 'clients:create', {
    name: 'Khaled Nour',
    phone: '01011110004',
    weight_kg: 90
  });
  const c4 = (c4Res && c4Res.value && c4Res.value.id) ? c4Res.value.id : 4;

  const c5Res = await h.call('create client c5', 'clients:create', {
    name: 'Youssef Nader',
    phone: '01011110005',
    weight_kg: 70
  });
  const c5 = (c5Res && c5Res.value && c5Res.value.id) ? c5Res.value.id : 5;

  await h.dump('seeded-clients');

  // 2. Subscriptions Create Matrix (15 combinations)
  // Helper to ensure deterministic payment timestamps
  const stampPayment = (subRes, dateStr) => {
    const subId = subRes && subRes.value && subRes.value.subscription_id;
    if (subId) {
      h.sql("UPDATE payments SET paid_at = ? WHERE subscription_id = ?", [dateStr + ' 12:00:00', subId]);
    }
    return subId;
  };

  // 1: c1 - pkg 1, full payment, immediate start
  const s1 = await h.call('create sub 1: c1 pkg 1 full immediate', 'subscriptions:create', {
    client_id: c1,
    package_id: 1,
    start_date: h.day(0),
    paid_amount: 200
  });
  stampPayment(s1, h.day(0));

  // 2: c1 - pkg 1, partial payment, future start
  const s2 = await h.call('create sub 2: c1 pkg 1 partial future', 'subscriptions:create', {
    client_id: c1,
    package_id: 1,
    start_date: h.day(30),
    paid_amount: 100
  });
  stampPayment(s2, h.day(30));

  // 3: c2 - pkg 1, zero payment, past start (expired)
  const s3 = await h.call('create sub 3: c2 pkg 1 zero past', 'subscriptions:create', {
    client_id: c2,
    package_id: 1,
    start_date: h.day(-40),
    paid_amount: 0
  });

  // 4: c2 - pkg 2, full payment, immediate start
  const s4 = await h.call('create sub 4: c2 pkg 2 full immediate', 'subscriptions:create', {
    client_id: c2,
    package_id: 2,
    start_date: h.day(0),
    paid_amount: 500
  });
  stampPayment(s4, h.day(0));

  // 5: c2 - pkg 2, partial payment, future start
  const s5 = await h.call('create sub 5: c2 pkg 2 partial future', 'subscriptions:create', {
    client_id: c2,
    package_id: 2,
    start_date: h.day(15),
    paid_amount: 300
  });
  stampPayment(s5, h.day(15));

  // 6: c3 - pkg 2, zero payment, immediate start
  const s6 = await h.call('create sub 6: c3 pkg 2 zero immediate', 'subscriptions:create', {
    client_id: c3,
    package_id: 2,
    start_date: h.day(0),
    paid_amount: 0
  });

  // 7: c3 - pkg 3, full payment, immediate start
  const s7 = await h.call('create sub 7: c3 pkg 3 full immediate', 'subscriptions:create', {
    client_id: c3,
    package_id: 3,
    start_date: h.day(0),
    paid_amount: 1500
  });
  stampPayment(s7, h.day(0));

  // 8: c3 - pkg 3, partial payment, immediate start
  const s8 = await h.call('create sub 8: c3 pkg 3 partial immediate', 'subscriptions:create', {
    client_id: c3,
    package_id: 3,
    start_date: h.day(0),
    paid_amount: 1000
  });
  stampPayment(s8, h.day(0));

  // 9: c4 - pkg 3, zero payment, future start
  const s9 = await h.call('create sub 9: c4 pkg 3 zero future', 'subscriptions:create', {
    client_id: c4,
    package_id: 3,
    start_date: h.day(5),
    paid_amount: 0
  });

  // 10: c4 - pkg 1, custom price 180, full payment 180, immediate
  const s10 = await h.call('create sub 10: c4 pkg 1 custom price full', 'subscriptions:create', {
    client_id: c4,
    package_id: 1,
    price: 180,
    paid_amount: 180,
    start_date: h.day(0)
  });
  stampPayment(s10, h.day(0));

  // 11: c4 - pkg 2, custom price 450, partial payment 200, past start
  const s11 = await h.call('create sub 11: c4 pkg 2 custom price partial past', 'subscriptions:create', {
    client_id: c4,
    package_id: 2,
    price: 450,
    paid_amount: 200,
    start_date: h.day(-60)
  });
  stampPayment(s11, h.day(-60));

  // 12: c1 - pkg 2, custom price 400, zero payment, future start
  const s12 = await h.call('create sub 12: c1 pkg 2 custom price zero future', 'subscriptions:create', {
    client_id: c1,
    package_id: 2,
    price: 400,
    paid_amount: 0,
    start_date: h.day(60)
  });

  // 13: c2 - pkg 3, custom price 1400, partial payment 700, immediate
  const s13 = await h.call('create sub 13: c2 pkg 3 custom price partial immediate', 'subscriptions:create', {
    client_id: c2,
    package_id: 3,
    price: 1400,
    paid_amount: 700,
    start_date: h.day(0)
  });
  stampPayment(s13, h.day(0));

  // 14: c5 - pkg 1, full payment, past start (client becomes expired)
  const s14 = await h.call('create sub 14: c5 pkg 1 past expired', 'subscriptions:create', {
    client_id: c5,
    package_id: 1,
    price: 200,
    paid_amount: 200,
    start_date: h.day(-35)
  });
  stampPayment(s14, h.day(-35));

  // 15: invalid package
  await h.call('create sub 15: invalid package', 'subscriptions:create', {
    client_id: c1,
    package_id: 9999,
    paid_amount: 100
  });

  // Inspect client statuses and debt after creations
  await h.call('getById c1 after matrix', 'clients:getById', { id: c1 });
  await h.call('getById c2 after matrix', 'clients:getById', { id: c2 });
  await h.call('getById c3 after matrix', 'clients:getById', { id: c3 });
  await h.call('getById c4 after matrix', 'clients:getById', { id: c4 });
  await h.dump('after-create-matrix');

  // 3. Renewals
  // 3a. Renew c1 active plan with stacking (new start = current end + 1)
  const ren1 = await h.call('renew c1 with stacking', 'subscriptions:renew', {
    client_id: c1,
    package_id: 1,
    stack_after_current: true,
    paid_amount: 200
  });
  stampPayment(ren1, h.day(90));

  // 3b. Renew c5 expired plan (starts today)
  const ren2 = await h.call('renew c5 expired plan', 'subscriptions:renew', {
    client_id: c5,
    package_id: 1,
    start_date: h.day(0),
    paid_amount: 200
  });
  stampPayment(ren2, h.day(0));

  // 3c. Renew c3 with custom discounted price and partial payment
  const ren3 = await h.call('renew c3 custom discount partial', 'subscriptions:renew', {
    client_id: c3,
    package_id: 1,
    price: 175,
    paid_amount: 100,
    start_date: h.day(0)
  });
  stampPayment(ren3, h.day(0));

  // 3d. Renew with invalid package
  await h.call('renew invalid package', 'subscriptions:renew', {
    client_id: c1,
    package_id: 9999,
    paid_amount: 100
  });

  await h.call('getById c1 after renewals', 'clients:getById', { id: c1 });
  await h.call('getById c3 after renewals', 'clients:getById', { id: c3 });
  await h.call('getById c5 after renewals', 'clients:getById', { id: c5 });
  await h.dump('after-renewals');

  // 4. Updates
  const subToUpdate = (s1 && s1.value && s1.value.subscription_id) ? s1.value.subscription_id : 1;
  // 4a. Update price, paid_amount, dates, note
  await h.call('update sub 1 valid', 'subscriptions:update', {
    subscriptionId: subToUpdate,
    clientId: c1,
    price: 250,
    paidAmount: 250,
    startDate: h.day(-5),
    endDate: h.day(25),
    note: 'Updated sub 1 price and dates'
  });

  // 4b. Update sub 2 price and remaining
  const sub2Id = (s2 && s2.value && s2.value.subscription_id) ? s2.value.subscription_id : 2;
  await h.call('update sub 2 partial', 'subscriptions:update', {
    id: sub2Id,
    price: 220,
    paidAmount: 150
  });

  // 4c. Update non-existent subscription
  await h.call('update missing sub', 'subscriptions:update', {
    subscriptionId: 9999,
    price: 300
  });

  // 4d. Update without sub id
  await h.call('update without subId', 'subscriptions:update', {
    price: 300
  });

  await h.call('getById c1 after updates', 'clients:getById', { id: c1 });
  await h.dump('after-updates');

  // 5. Subscription History
  await h.call('getHistory c1', 'subscriptions:getHistory', { client_id: c1 });
  await h.call('getHistory c2', 'subscriptions:getHistory', { client_id: c2 });
  await h.call('getHistory c3', 'subscriptions:getHistory', { client_id: c3 });
  await h.call('getHistory c4', 'subscriptions:getHistory', { client_id: c4 });

  // 6. Check-ins
  // 6a. Active client check-in
  await h.call('checkIn c1 active', 'subscriptions:checkIn', { query: '01011110001' });

  // 6b. Same client check-in second time
  await h.call('checkIn c1 second time', 'subscriptions:checkIn', { query: 'Ali Hassan' });

  // 6c. Freeze a sub and test frozen check-in
  h.sql("UPDATE subscriptions SET status = 'frozen', is_frozen = 1 WHERE client_id = ?", [c2]);
  h.sql("UPDATE clients SET status = 'frozen', is_frozen = 1 WHERE id = ?", [c2]);
  await h.call('checkIn c2 frozen', 'subscriptions:checkIn', { query: '01011110002' });

  // 6d. Expired client check-in (c5 before renewal was expired, let's test a client with expired sub)
  h.sql("UPDATE subscriptions SET status = 'expired', end_date = ? WHERE client_id = ?", [h.day(-10), c4]);
  h.sql("UPDATE clients SET status = 'expired', end_date = ? WHERE id = ?", [h.day(-10), c4]);
  await h.call('checkIn c4 expired', 'subscriptions:checkIn', { query: '01011110004' });

  // 6e. Not found query
  await h.call('checkIn nonexistent client', 'subscriptions:checkIn', { query: 'ghost_person' });

  // 6f. Empty query
  await h.call('checkIn empty query', 'subscriptions:checkIn', { query: '' });

  // 6g. checkin:create
  await h.call('checkin:create c1', 'checkin:create', { clientId: c1, notes: 'Morning cardio' });
  await h.call('checkin:create c3', 'checkin:create', { clientId: c3, notes: 'Evening weights' });

  await h.dump('after-checkins');

  // 7. Deletion
  const subToDelete = (s8 && s8.value && s8.value.subscription_id) ? s8.value.subscription_id : 8;

  // 7a. Reception unauthorized delete
  await h.call('delete sub unauthorized reception', 'subscriptions:delete', {
    id: subToDelete,
    role: 'reception'
  });

  // 7b. Missing subscription id
  await h.call('delete sub missing id', 'subscriptions:delete', {
    role: 'owner'
  });

  // 7c. Non-existent subscription
  await h.call('delete non-existent sub', 'subscriptions:delete', {
    id: 9999,
    role: 'owner'
  });

  // 7d. Owner delete valid subscription (reverts financials and recalculates debt)
  await h.call('delete sub valid owner', 'subscriptions:delete', {
    id: subToDelete,
    role: 'owner'
  });

  await h.call('getById c3 after delete', 'clients:getById', { id: c3 });
  await h.dump('final-subscriptions');
};
