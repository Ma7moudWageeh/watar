'use strict';

const assert = require('assert');
const {
  validateFreezeEligibility,
  calculateFreeze
} = require('../../../electron/domain/subscriptionRules');

// 1. validateFreezeEligibility: active is allowed
assert.deepStrictEqual(validateFreezeEligibility('active'), { allowed: true });

// 2. validateFreezeEligibility: frozen is rejected
assert.deepStrictEqual(validateFreezeEligibility('frozen'), {
  allowed: false,
  error: "Cannot freeze subscription with status 'frozen'"
});

// 3. validateFreezeEligibility: expired is rejected
assert.deepStrictEqual(validateFreezeEligibility('expired'), {
  allowed: false,
  error: "Cannot freeze subscription with status 'expired'"
});

// 4. validateFreezeEligibility: null status is rejected
assert.deepStrictEqual(validateFreezeEligibility(null), {
  allowed: false,
  error: "Cannot freeze subscription with status 'null'"
});

// 5. calculateFreeze: indefinite freeze
assert.deepStrictEqual(
  calculateFreeze({
    mode: 'indefinite',
    freezeDate: '2026-06-15',
    currentEndDate: '2026-07-15'
  }),
  {
    freezeMode: 'indefinite',
    freezeDate: '2026-06-15',
    freezeEndDate: null,
    endDate: '2026-07-15',
    isFrozen: 1,
    status: 'frozen'
  }
);

// 6. calculateFreeze: default mode is indefinite
assert.deepStrictEqual(
  calculateFreeze({
    freezeDate: '2026-06-15',
    currentEndDate: '2026-07-15'
  }),
  {
    freezeMode: 'indefinite',
    freezeDate: '2026-06-15',
    freezeEndDate: null,
    endDate: '2026-07-15',
    isFrozen: 1,
    status: 'frozen'
  }
);

// 7. calculateFreeze: timed freeze 7 days
assert.deepStrictEqual(
  calculateFreeze({
    mode: 'timed',
    freezeDays: 7,
    freezeDate: '2026-06-15',
    currentEndDate: '2026-07-15'
  }),
  {
    freezeMode: 'timed',
    freezeDate: '2026-06-15',
    freezeEndDate: '2026-06-22',
    endDate: '2026-07-15',
    isFrozen: 1,
    status: 'frozen'
  }
);

// 8. calculateFreeze: timed freeze string days parsed correctly
assert.deepStrictEqual(
  calculateFreeze({
    mode: 'timed',
    freezeDays: '14',
    freezeDate: '2026-06-15',
    currentEndDate: '2026-07-15'
  }),
  {
    freezeMode: 'timed',
    freezeDate: '2026-06-15',
    freezeEndDate: '2026-06-29',
    endDate: '2026-07-15',
    isFrozen: 1,
    status: 'frozen'
  }
);

// 9. calculateFreeze: timed freeze month rollover
assert.deepStrictEqual(
  calculateFreeze({
    mode: 'timed',
    freezeDays: 10,
    freezeDate: '2026-01-25',
    currentEndDate: '2026-02-25'
  }),
  {
    freezeMode: 'timed',
    freezeDate: '2026-01-25',
    freezeEndDate: '2026-02-04',
    endDate: '2026-02-25',
    isFrozen: 1,
    status: 'frozen'
  }
);

// 10. calculateFreeze: timed freeze throws on 0 days
assert.throws(() => {
  calculateFreeze({
    mode: 'timed',
    freezeDays: 0,
    freezeDate: '2026-06-15',
    currentEndDate: '2026-07-15'
  });
}, /Freeze days must be a positive number for timed freeze\./);

// 11. calculateFreeze: timed freeze throws on negative days
assert.throws(() => {
  calculateFreeze({
    mode: 'timed',
    freezeDays: -5,
    freezeDate: '2026-06-15',
    currentEndDate: '2026-07-15'
  });
}, /Freeze days must be a positive number for timed freeze\./);

// 12. calculateFreeze: timed freeze throws on missing/invalid days
assert.throws(() => {
  calculateFreeze({
    mode: 'timed',
    freezeDays: null,
    freezeDate: '2026-06-15',
    currentEndDate: '2026-07-15'
  });
}, /Freeze days must be a positive number for timed freeze\./);

console.log('OK 6.3');
