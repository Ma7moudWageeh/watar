'use strict';

const assert = require('assert');
const {
  validateUnfreezeEligibility,
  calculateUnfreeze
} = require('../../../electron/domain/subscriptionRules');

// 1. validateUnfreezeEligibility: frozen is allowed
assert.deepStrictEqual(validateUnfreezeEligibility('frozen'), { allowed: true });

// 2. validateUnfreezeEligibility: active is rejected
assert.deepStrictEqual(validateUnfreezeEligibility('active'), {
  allowed: false,
  error: 'Subscription is not frozen'
});

// 3. validateUnfreezeEligibility: expired is rejected
assert.deepStrictEqual(validateUnfreezeEligibility('expired'), {
  allowed: false,
  error: 'Subscription is not frozen'
});

// 4. calculateUnfreeze: indefinite mode, 5 days elapsed
const res1 = calculateUnfreeze({
  sub: {
    end_date: '2026-07-01',
    frozen_on: '2026-06-10',
    freeze_mode: 'indefinite',
    frozen_days: 0
  },
  today: '2026-06-15'
});
assert.strictEqual(res1.end_date, '2026-07-06');
assert.strictEqual(res1.added_days, 5);
assert.strictEqual(res1.totalFrozenDays, 5);
assert.strictEqual(res1.status, 'active');
assert.strictEqual(res1.isFrozen, 0);

// 5. calculateUnfreeze: indefinite mode, month rollover on end date
const res2 = calculateUnfreeze({
  sub: {
    end_date: '2026-01-25',
    frozen_on: '2026-01-01',
    freeze_mode: 'indefinite',
    frozen_days: 0
  },
  today: '2026-01-11'
});
assert.strictEqual(res2.end_date, '2026-02-04');
assert.strictEqual(res2.added_days, 10);

// 6. calculateUnfreeze: accumulates previously existing frozen_days
const res3 = calculateUnfreeze({
  sub: {
    end_date: '2026-07-01',
    frozen_on: '2026-06-10',
    freeze_mode: 'indefinite',
    frozen_days: 7
  },
  today: '2026-06-15'
});
assert.strictEqual(res3.totalFrozenDays, 12);
assert.strictEqual(res3.added_days, 5);

// 7. calculateUnfreeze: timed mode, unfreeze early (elapsed < requested)
const res4 = calculateUnfreeze({
  sub: {
    end_date: '2026-07-01',
    frozen_on: '2026-06-10',
    freeze_mode: 'timed',
    freeze_end_date: '2026-06-24', // 14 requested days
    frozen_days: 0
  },
  today: '2026-06-15' // 5 elapsed days
});
assert.strictEqual(res4.added_days, 5);
assert.strictEqual(res4.end_date, '2026-07-06');

// 8. calculateUnfreeze: timed mode, unfreeze late is capped to requested days
const res5 = calculateUnfreeze({
  sub: {
    end_date: '2026-07-01',
    frozen_on: '2026-06-10',
    freeze_mode: 'timed',
    freeze_end_date: '2026-06-24', // 14 requested days
    frozen_days: 0
  },
  today: '2026-07-10' // 30 elapsed days -> must be capped to 14
});
assert.strictEqual(res5.added_days, 14);
assert.strictEqual(res5.end_date, '2026-07-15');

// 9. calculateUnfreeze: timed mode, exact end date
const res6 = calculateUnfreeze({
  sub: {
    end_date: '2026-07-01',
    frozen_on: '2026-06-10',
    freeze_mode: 'timed',
    freeze_end_date: '2026-06-20', // 10 requested days
    frozen_days: 0
  },
  today: '2026-06-20' // 10 elapsed days
});
assert.strictEqual(res6.added_days, 10);
assert.strictEqual(res6.end_date, '2026-07-11');

// 10. calculateUnfreeze: fallback to freeze_date if frozen_on missing
const res7 = calculateUnfreeze({
  sub: {
    end_date: '2026-07-01',
    freeze_date: '2026-06-12',
    freeze_mode: 'indefinite',
    frozen_days: 0
  },
  today: '2026-06-15'
});
assert.strictEqual(res7.added_days, 3);
assert.strictEqual(res7.end_date, '2026-07-04');

// 11. calculateUnfreeze: year transition on shifted end date
const res8 = calculateUnfreeze({
  sub: {
    end_date: '2026-12-28',
    frozen_on: '2026-12-01',
    freeze_mode: 'indefinite',
    frozen_days: 0
  },
  today: '2026-12-06'
});
assert.strictEqual(res8.end_date, '2027-01-02');

console.log('OK 6.4');
