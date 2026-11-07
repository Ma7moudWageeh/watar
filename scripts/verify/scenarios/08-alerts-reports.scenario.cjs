// Scenario 08-alerts-reports: covers all alerts and notifications queries, expiration thresholds, birthday matches, and financial reports/historical monthly aggregations.
'use strict';

module.exports = async function run(h) {
  const todayStr = h.day(0);
  const [y, m, d] = todayStr.split('-');
  const bdayToday = '1995-' + m + '-' + d;

  const tomorrowStr = h.day(1);
  const [y2, m2, d2] = tomorrowStr.split('-');
  const bdayTomorrow = '1996-' + m2 + '-' + d2;

  const currentMonth = todayStr.slice(0, 7);
  const lastMonth = h.day(-35).slice(0, 7);
  const twoMonthsAgo = h.day(-65).slice(0, 7);

  // 1. Initial queries on empty database
  await h.call('alerts:getExpiringSoon initial', 'alerts:getExpiringSoon');
  await h.call('alerts:getExpired initial', 'alerts:getExpired');
  await h.call('alerts:getCounts initial', 'alerts:getCounts');
  await h.call('alerts:getAll initial', 'alerts:getAll');
  await h.call('notifications:getAll initial', 'notifications:getAll');
  await h.call('notifications:getTodayBirthdays initial', 'notifications:getTodayBirthdays');
  await h.call('reports:getDashboardMetrics initial', 'reports:getDashboardMetrics');
  await h.call('reports:getSummary initial', 'reports:getSummary');
  await h.call('reports:getClientDistribution initial', 'reports:getClientDistribution');
  await h.call('reports:getHistoricalMonthlyData initial', 'reports:getHistoricalMonthlyData');
  await h.dump('initial-alerts-reports');

  // 2. Seed Clients
  // Client 1: Birthday today, subscription expires today
  h.sql(
    "INSERT INTO clients (id, name, phone, date_of_birth, client_code, weight_kg, status, start_date, end_date) VALUES (1, 'Client Expiring Today', '01010000001', ?, 'C-001', 75, 'active', ?, ?)",
    [bdayToday, h.day(-29), h.day(0)]
  );

  // Client 2: Birthday tomorrow, subscription expires tomorrow
  h.sql(
    "INSERT INTO clients (id, name, phone, date_of_birth, client_code, weight_kg, status, start_date, end_date) VALUES (2, 'Client Expiring Tomorrow', '01010000002', ?, 'C-002', 80, 'active', ?, ?)",
    [bdayTomorrow, h.day(-28), h.day(1)]
  );

  // Client 3: Subscription expires in 3 days
  h.sql(
    "INSERT INTO clients (id, name, phone, date_of_birth, client_code, weight_kg, status, start_date, end_date) VALUES (3, 'Client Expiring in 3 Days', '01010000003', '1992-05-15', 'C-003', 68, 'active', ?, ?)",
    [h.day(-26), h.day(3)]
  );

  // Client 4: Subscription expires in 7 days
  h.sql(
    "INSERT INTO clients (id, name, phone, date_of_birth, client_code, weight_kg, status, start_date, end_date) VALUES (4, 'Client Expiring in 7 Days', '01010000004', '1990-08-20', 'C-004', 85, 'active', ?, ?)",
    [h.day(-82), h.day(7)]
  );

  // Client 5: Subscription expires in 8 days
  h.sql(
    "INSERT INTO clients (id, name, phone, date_of_birth, client_code, weight_kg, status, start_date, end_date) VALUES (5, 'Client Expiring in 8 Days', '01010000005', '1993-11-10', 'C-005', 72, 'active', ?, ?)",
    [h.day(-81), h.day(8)]
  );

  // Client 6: Subscription expired 10 days ago
  h.sql(
    "INSERT INTO clients (id, name, phone, date_of_birth, client_code, weight_kg, status, start_date, end_date) VALUES (6, 'Client Expired Past', '01010000006', '1988-03-25', 'C-006', 90, 'expired', ?, ?)",
    [h.day(-40), h.day(-10)]
  );

  // Client 7: Frozen subscription
  h.sql(
    "INSERT INTO clients (id, name, phone, date_of_birth, client_code, weight_kg, status, is_frozen, start_date, end_date) VALUES (7, 'Client Frozen Today', '01010000007', '1994-07-07', 'C-007', 70, 'frozen', 1, ?, ?)",
    [h.day(-15), h.day(14)]
  );

  // Client 8: Inactive client without any subscriptions
  h.sql(
    "INSERT INTO clients (id, name, phone, date_of_birth, client_code, weight_kg, status) VALUES (8, 'Client Inactive No Subs', '01010000008', '1999-01-01', 'C-008', 65, 'inactive')"
  );

  // 3. Seed Subscriptions
  h.sql(
    "INSERT INTO subscriptions (id, client_id, package_id, start_date, end_date, price, paid_amount, status) VALUES (1, 1, 1, ?, ?, 200, 200, 'active')",
    [h.day(-29), h.day(0)]
  );

  h.sql(
    "INSERT INTO subscriptions (id, client_id, package_id, start_date, end_date, price, paid_amount, status) VALUES (2, 2, 1, ?, ?, 200, 200, 'active')",
    [h.day(-28), h.day(1)]
  );

  h.sql(
    "INSERT INTO subscriptions (id, client_id, package_id, start_date, end_date, price, paid_amount, status) VALUES (3, 3, 1, ?, ?, 200, 200, 'active')",
    [h.day(-26), h.day(3)]
  );

  h.sql(
    "INSERT INTO subscriptions (id, client_id, package_id, start_date, end_date, price, paid_amount, status) VALUES (4, 4, 2, ?, ?, 500, 500, 'active')",
    [h.day(-82), h.day(7)]
  );

  h.sql(
    "INSERT INTO subscriptions (id, client_id, package_id, start_date, end_date, price, paid_amount, status) VALUES (5, 5, 2, ?, ?, 500, 500, 'active')",
    [h.day(-81), h.day(8)]
  );

  h.sql(
    "INSERT INTO subscriptions (id, client_id, package_id, start_date, end_date, price, paid_amount, status) VALUES (6, 6, 1, ?, ?, 200, 200, 'expired')",
    [h.day(-40), h.day(-10)]
  );

  h.sql(
    "INSERT INTO subscriptions (id, client_id, package_id, start_date, end_date, price, paid_amount, status, is_frozen, freeze_mode, frozen_on) VALUES (7, 7, 1, ?, ?, 200, 200, 'frozen', 1, 'indefinite', ?)",
    [h.day(-15), h.day(14), h.day(0)]
  );

  // 4. Seed Payments spread across 3 months
  h.sql(
    "INSERT INTO payments (id, client_id, subscription_id, amount, type, note, paid_at) VALUES (1, 1, 1, 200, 'subscription', 'Sub 1 payment', ?)",
    [h.day(0) + ' 10:00:00']
  );

  h.sql(
    "INSERT INTO payments (id, client_id, subscription_id, amount, type, note, paid_at) VALUES (2, 2, 2, 200, 'subscription', 'Sub 2 payment', ?)",
    [h.day(-5) + ' 14:00:00']
  );

  h.sql(
    "INSERT INTO payments (id, client_id, subscription_id, amount, type, note, paid_at) VALUES (3, 3, 3, 500, 'subscription', 'Sub 3 payment', ?)",
    [h.day(-35) + ' 11:00:00']
  );

  h.sql(
    "INSERT INTO payments (id, client_id, subscription_id, amount, type, note, paid_at) VALUES (4, 4, 4, 1500, 'subscription', 'Sub 4 payment', ?)",
    [h.day(-65) + ' 15:00:00']
  );

  // 5. Seed Expenses spread across 3 months
  h.sql(
    "INSERT INTO expenses (id, title, amount, category, description, expense_date) VALUES (1, 'Electricity', 350, 'Utilities', 'Gym electricity', ?)",
    [h.day(0)]
  );

  h.sql(
    "INSERT INTO expenses (id, title, amount, category, description, expense_date) VALUES (2, 'Maintenance', 450, 'Maintenance', 'Cable repair', ?)",
    [h.day(-35)]
  );

  h.sql(
    "INSERT INTO expenses (id, title, amount, category, description, expense_date) VALUES (3, 'Weights Purchase', 2000, 'Equipment', 'Dumbbell set', ?)",
    [h.day(-65)]
  );

  await h.dump('after-seeded-data');

  // 6. Test alerts:* channels
  // 6a. alerts:getExpiringSoon (should capture subs 1 and 2, which expire in 0 and 1 days)
  await h.call('alerts:getExpiringSoon', 'alerts:getExpiringSoon');

  // 6b. alerts:getExpired with different day thresholds
  await h.call('alerts:getExpired default 30 days', 'alerts:getExpired');
  await h.call('alerts:getExpired 7 days', 'alerts:getExpired', { days: 7 });
  await h.call('alerts:getExpired 60 days', 'alerts:getExpired', { days: 60 });

  // 6c. alerts:getCounts
  await h.call('alerts:getCounts', 'alerts:getCounts');

  // 6d. alerts:getAll
  await h.call('alerts:getAll', 'alerts:getAll');

  // 7. Test notifications:* channels
  await h.call('notifications:getAll', 'notifications:getAll');
  await h.call('notifications:getTodayBirthdays', 'notifications:getTodayBirthdays');

  // 8. Test reports:* channels
  // 8a. reports:getDashboardMetrics
  await h.call('reports:getDashboardMetrics default', 'reports:getDashboardMetrics');
  await h.call('reports:getDashboardMetrics customMonth current', 'reports:getDashboardMetrics', { customMonth: currentMonth });

  // 8b. reports:getSummary with timeframes
  await h.call('reports:getSummary default month', 'reports:getSummary');
  await h.call('reports:getSummary today', 'reports:getSummary', { timeframe: 'today' });
  await h.call('reports:getSummary week', 'reports:getSummary', { timeframe: 'week' });
  await h.call('reports:getSummary all', 'reports:getSummary', { timeframe: 'all' });
  await h.call('reports:getSummary custom_month current', 'reports:getSummary', { timeframe: 'custom_month', customMonth: currentMonth });
  await h.call('reports:getSummary custom_month last', 'reports:getSummary', { timeframe: 'custom_month', customMonth: lastMonth });
  await h.call('reports:getSummary custom_month older', 'reports:getSummary', { timeframe: 'custom_month', customMonth: twoMonthsAgo });

  // 8c. reports:getClientDistribution
  await h.call('reports:getClientDistribution', 'reports:getClientDistribution');

  // 8d. reports:getHistoricalMonthlyData
  await h.call('reports:getHistoricalMonthlyData continuous', 'reports:getHistoricalMonthlyData');
  await h.call('reports:getHistoricalMonthlyData selected current', 'reports:getHistoricalMonthlyData', { selectedMonth: currentMonth });
  await h.call('reports:getHistoricalMonthlyData selected last', 'reports:getHistoricalMonthlyData', { selectedMonth: lastMonth });
  await h.call('reports:getHistoricalMonthlyData selected non-existent', 'reports:getHistoricalMonthlyData', { selectedMonth: '2020-01' });

  await h.dump('final-alerts-reports');
};
