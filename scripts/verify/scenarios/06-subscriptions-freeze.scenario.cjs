// Scenario 06-subscriptions-freeze: covers timed and indefinite freeze, unfreeze logic, elapsed days capping, error cases, and auto-unfreeze synchronization.
'use strict';

module.exports = async function run(h) {
  // 1. Seed 4 clients
  const c1Res = await h.call('create client c1', 'clients:create', {
    name: 'Ali Hassan',
    phone: '01011112221',
    weight_kg: 75
  });
  const c1 = (c1Res && c1Res.value && c1Res.value.id) ? c1Res.value.id : 1;

  const c2Res = await h.call('create client c2', 'clients:create', {
    name: 'Omar Tarek',
    phone: '01011112222',
    weight_kg: 80
  });
  const c2 = (c2Res && c2Res.value && c2Res.value.id) ? c2Res.value.id : 2;

  const c3Res = await h.call('create client c3', 'clients:create', {
    name: 'Mona Adel',
    phone: '01011112223',
    weight_kg: 65
  });
  const c3 = (c3Res && c3Res.value && c3Res.value.id) ? c3Res.value.id : 3;

  const c4Res = await h.call('create client c4', 'clients:create', {
    name: 'Khaled Nour',
    phone: '01011112224',
    weight_kg: 90
  });
  const c4 = (c4Res && c4Res.value && c4Res.value.id) ? c4Res.value.id : 4;

  // 2. Create subscriptions:
  // Sub 1 for c1: 1 Month active
  const s1Res = await h.call('create sub 1 (1 Month active)', 'subscriptions:create', {
    client_id: c1,
    package_id: 1,
    start_date: h.day(-5),
    paid_amount: 200
  });
  const s1 = (s1Res && s1Res.value && s1Res.value.subscription_id) ? s1Res.value.subscription_id : 1;

  // Sub 2 for c2: 3 Months active
  const s2Res = await h.call('create sub 2 (3 Months active)', 'subscriptions:create', {
    client_id: c2,
    package_id: 2,
    start_date: h.day(-10),
    paid_amount: 500
  });
  const s2 = (s2Res && s2Res.value && s2Res.value.subscription_id) ? s2Res.value.subscription_id : 2;

  // Sub 3 for c3: 1 Month active
  const s3Res = await h.call('create sub 3 (1 Month active)', 'subscriptions:create', {
    client_id: c3,
    package_id: 1,
    start_date: h.day(0),
    paid_amount: 200
  });
  const s3 = (s3Res && s3Res.value && s3Res.value.subscription_id) ? s3Res.value.subscription_id : 3;

  // Sub 4 for c4: 1 Month expired in past
  const s4Res = await h.call('create sub 4 (expired)', 'subscriptions:create', {
    client_id: c4,
    package_id: 1,
    start_date: h.day(-40),
    paid_amount: 200
  });
  const s4 = (s4Res && s4Res.value && s4Res.value.subscription_id) ? s4Res.value.subscription_id : 4;

  await h.call('getById c1 initial', 'clients:getById', { id: c1 });
  await h.call('getById c2 initial', 'clients:getById', { id: c2 });
  await h.call('getById c3 initial', 'clients:getById', { id: c3 });
  await h.call('getById c4 initial', 'clients:getById', { id: c4 });
  await h.dump('initial-subscriptions');

  // 3. Freeze cases
  // 3a. Freeze timed (3 days) with reason
  await h.call('freeze sub 1 timed 3 days with reason', 'subscriptions:freeze', {
    subscription_id: s1,
    mode: 'timed',
    freeze_days: 3,
    reason: 'Travel out of town'
  });
  await h.call('getById c1 after timed freeze', 'clients:getById', { id: c1 });

  // 3b. Freeze already frozen subscription (fails)
  await h.call('freeze sub 1 already frozen', 'subscriptions:freeze', {
    subscription_id: s1,
    mode: 'timed',
    freeze_days: 5
  });

  // 3c. Freeze timed without valid freeze_days (fails)
  await h.call('freeze timed invalid days', 'subscriptions:freeze', {
    subscription_id: s2,
    mode: 'timed',
    freeze_days: 0
  });

  // 3d. Freeze timed (30 days) without reason
  await h.call('freeze sub 2 timed 30 days no reason', 'subscriptions:freeze', {
    subscription_id: s2,
    mode: 'timed',
    freeze_days: 30
  });
  await h.call('getById c2 after timed freeze', 'clients:getById', { id: c2 });

  // 3e. Freeze indefinite with reason
  await h.call('freeze sub 3 indefinite with reason', 'subscriptions:freeze', {
    subscription_id: s3,
    mode: 'indefinite',
    reason: 'Medical injury'
  });
  await h.call('getById c3 after indefinite freeze', 'clients:getById', { id: c3 });

  // 3f. Freeze expired subscription (fails)
  await h.call('freeze expired sub 4', 'subscriptions:freeze', {
    subscription_id: s4,
    mode: 'indefinite'
  });

  // 3g. Freeze non-existent subscription (fails)
  await h.call('freeze missing sub', 'subscriptions:freeze', {
    subscription_id: 9999,
    mode: 'indefinite'
  });

  await h.dump('after-freezes');

  // 4. Unfreeze cases
  // 4a. Unfreeze immediately timed freeze sub 1
  await h.call('unfreeze sub 1 immediately', 'subscriptions:unfreeze', {
    subscription_id: s1
  });
  await h.call('getById c1 after immediate unfreeze', 'clients:getById', { id: c1 });

  // 4b. Unfreeze non-frozen subscription (fails)
  await h.call('unfreeze non-frozen sub 1', 'subscriptions:unfreeze', {
    subscription_id: s1
  });

  // 4c. Unfreeze sub 3 after backdating frozen_on to 7 days ago via h.sql
  h.sql("UPDATE subscriptions SET frozen_on = ? WHERE id = ?", [h.day(-7), s3]);
  await h.call('unfreeze sub 3 backdated 7 days', 'subscriptions:unfreeze', {
    subscription_id: s3
  });
  await h.call('getById c3 after backdated unfreeze', 'clients:getById', { id: c3 });

  // 4d. Unfreeze timed freeze sub 2 early (before freeze_end_date)
  await h.call('unfreeze sub 2 timed early', 'subscriptions:unfreeze', {
    subscription_id: s2
  });
  await h.call('getById c2 after early unfreeze', 'clients:getById', { id: c2 });

  // 4e. Unfreeze non-existent subscription (fails)
  await h.call('unfreeze missing sub', 'subscriptions:unfreeze', {
    subscription_id: 9999
  });

  await h.dump('after-unfreezes');

  // 5. Time travel for auto-unfreeze via syncAllSubscriptionStatuses
  // Set timed freeze on sub 1 where freeze_end_date is in the past (yesterday), frozen 5 days ago
  h.sql(
    "UPDATE subscriptions SET status = 'frozen', is_frozen = 1, freeze_mode = 'timed', frozen_on = ?, freeze_date = ?, freeze_end_date = ? WHERE id = ?",
    [h.day(-5), h.day(-5), h.day(-1), s1]
  );
  h.sql("UPDATE clients SET status = 'frozen', is_frozen = 1 WHERE id = ?", [c1]);
  await h.dump('before-auto-unfreeze-time-travel');

  // Call runtime callers of syncAllSubscriptionStatuses
  await h.call('sync caller: clients:getStats', 'clients:getStats');
  await h.call('sync caller: clients:getAll', 'clients:getAll', {});
  await h.call('sync caller: subscriptions:getHistory', 'subscriptions:getHistory', { client_id: c1 });
  await h.call('sync caller: subscriptions:checkIn', 'subscriptions:checkIn', { query: 'Ali Hassan' });
  await h.call('sync caller: checkin:create', 'checkin:create', { clientId: c1, notes: 'Auto-unfreeze sync verification' });
  await h.call('sync caller: alerts:getCounts', 'alerts:getCounts');
  await h.call('sync caller: alerts:getExpiringSoon', 'alerts:getExpiringSoon');
  await h.call('sync caller: alerts:getExpired', 'alerts:getExpired');
  await h.call('sync caller: reports:getDashboardMetrics', 'reports:getDashboardMetrics');

  // Verify sub 1 is now automatically unfrozen and active
  await h.call('getById c1 after auto-unfreeze', 'clients:getById', { id: c1 });
  await h.dump('final-freeze-sync');
};
