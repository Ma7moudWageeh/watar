'use strict';

const assert = require('assert');
const {
  addDays,
  daysBetween,
  calculateSubscriptionPeriod,
  calculateRenewalPeriod,
  calculateUpdatedPeriod
} = require('../../../electron/domain/subscriptionRules');

// 1. addDays: zero offset
assert.strictEqual(addDays('2026-01-01', 0), '2026-01-01');

// 2. addDays: positive offset
assert.strictEqual(addDays('2026-01-01', 1), '2026-01-02');

// 3. addDays: 30 days
assert.strictEqual(addDays('2026-01-01', 29), '2026-01-30');

// 4. addDays: month rollover
assert.strictEqual(addDays('2026-01-31', 1), '2026-02-01');

// 5. addDays: non-leap February rollover
assert.strictEqual(addDays('2026-02-28', 1), '2026-03-01');

// 6. addDays: leap year February 29
assert.strictEqual(addDays('2024-02-28', 1), '2024-02-29');

// 7. addDays: year rollover
assert.strictEqual(addDays('2026-12-31', 1), '2027-01-01');

// 8. addDays: negative offset
assert.strictEqual(addDays('2026-05-10', -5), '2026-05-05');

// 9. daysBetween: same day clamped to 1
assert.strictEqual(daysBetween('2026-01-01', '2026-01-01'), 1);

// 10. daysBetween: consecutive days
assert.strictEqual(daysBetween('2026-01-01', '2026-01-02'), 1);

// 11. daysBetween: 30-day difference
assert.strictEqual(daysBetween('2026-01-01', '2026-01-31'), 30);

// 12. calculateSubscriptionPeriod: standard 30 days (start + duration - 1)
assert.deepStrictEqual(
  calculateSubscriptionPeriod({ startDate: '2026-06-01', durationDays: 30 }),
  { startDate: '2026-06-01', endDate: '2026-06-30', durationDays: 30 }
);

// 13. calculateSubscriptionPeriod: 1 day subscription
assert.deepStrictEqual(
  calculateSubscriptionPeriod({ startDate: '2026-06-01', durationDays: 1 }),
  { startDate: '2026-06-01', endDate: '2026-06-01', durationDays: 1 }
);

// 14. calculateRenewalPeriod: consecutive stacking after active plan
assert.deepStrictEqual(
  calculateRenewalPeriod({
    latestSubEndDate: '2026-06-30',
    requestedStartDate: null,
    durationDays: 30,
    today: '2026-06-15',
    shouldStack: true
  }),
  { startDate: '2026-07-01', endDate: '2026-07-30', durationDays: 30 }
);

// 15. calculateRenewalPeriod: no stacking when shouldStack is false
assert.deepStrictEqual(
  calculateRenewalPeriod({
    latestSubEndDate: '2026-06-30',
    requestedStartDate: null,
    durationDays: 30,
    today: '2026-06-15',
    shouldStack: false
  }),
  { startDate: '2026-06-15', endDate: '2026-07-14', durationDays: 30 }
);

// 16. calculateRenewalPeriod: explicit requestedStartDate overrides stacking
assert.deepStrictEqual(
  calculateRenewalPeriod({
    latestSubEndDate: '2026-06-30',
    requestedStartDate: '2026-08-01',
    durationDays: 30,
    today: '2026-06-15',
    shouldStack: true
  }),
  { startDate: '2026-08-01', endDate: '2026-08-30', durationDays: 30 }
);

// 17. calculateRenewalPeriod: expired previous plan defaults to today
assert.deepStrictEqual(
  calculateRenewalPeriod({
    latestSubEndDate: '2026-05-01',
    requestedStartDate: null,
    durationDays: 30,
    today: '2026-06-15',
    shouldStack: true
  }),
  { startDate: '2026-06-15', endDate: '2026-07-14', durationDays: 30 }
);

// 18. calculateUpdatedPeriod: recalculates durationDays as daysBetween + 1
assert.deepStrictEqual(
  calculateUpdatedPeriod({ startDate: '2026-01-01', endDate: '2026-01-30' }),
  { startDate: '2026-01-01', endDate: '2026-01-30', durationDays: 30 }
);

// 19. calculateUpdatedPeriod: missing dates falls back to fallbackDurationDays
assert.deepStrictEqual(
  calculateUpdatedPeriod({ startDate: null, endDate: null, fallbackDurationDays: 45 }),
  { startDate: null, endDate: null, durationDays: 45 }
);

console.log('OK 6.2');
