'use strict';

const assert = require('assert');
const {
  determineInitialStatus,
  determineUpdatedStatus,
  determineSubscriptionStatus,
  determineRollbackStatus,
  isSubscriptionActive,
  isSubscriptionFrozen,
  isSubscriptionExpired
} = require('../../../electron/domain/subscriptionRules');

const today = '2026-06-15';

// 1. determineInitialStatus: future end_date is active
assert.strictEqual(determineInitialStatus('2026-07-15', today), 'active');

// 2. determineInitialStatus: same day end_date is active
assert.strictEqual(determineInitialStatus(today, today), 'active');

// 3. determineInitialStatus: past end_date is expired
assert.strictEqual(determineInitialStatus('2026-06-14', today), 'expired');

// 4. determineUpdatedStatus: frozen status preserved regardless of date
assert.strictEqual(
  determineUpdatedStatus({ currentStatus: 'frozen', newEndDate: '2026-01-01', today }),
  'frozen'
);

// 5. determineUpdatedStatus: active with past end_date becomes expired
assert.strictEqual(
  determineUpdatedStatus({ currentStatus: 'active', newEndDate: '2026-06-14', today }),
  'expired'
);

// 6. determineUpdatedStatus: active with future end_date stays active
assert.strictEqual(
  determineUpdatedStatus({ currentStatus: 'active', newEndDate: '2026-07-15', today }),
  'active'
);

// 7. determineSubscriptionStatus: frozen flag takes precedence
assert.strictEqual(
  determineSubscriptionStatus({ status: 'active', isFrozen: 1, endDate: '2026-07-15', today }),
  'frozen'
);

// 8. determineSubscriptionStatus: expired date returns expired
assert.strictEqual(
  determineSubscriptionStatus({ status: 'active', isFrozen: 0, endDate: '2026-06-01', today }),
  'expired'
);

// 9. determineSubscriptionStatus: active future date returns active
assert.strictEqual(
  determineSubscriptionStatus({ status: 'active', isFrozen: 0, endDate: '2026-06-20', today }),
  'active'
);

// 10. determineRollbackStatus: null sub returns active
assert.strictEqual(determineRollbackStatus(null, today), 'active');

// 11. determineRollbackStatus: frozen sub returns frozen
assert.strictEqual(
  determineRollbackStatus({ status: 'frozen', is_frozen: 1, end_date: '2026-07-01' }, today),
  'frozen'
);

// 12. determineRollbackStatus: expired sub returns expired
assert.strictEqual(
  determineRollbackStatus({ status: 'active', is_frozen: 0, end_date: '2026-05-01' }, today),
  'expired'
);

// 13. determineRollbackStatus: active sub returns active
assert.strictEqual(
  determineRollbackStatus({ status: 'active', is_frozen: 0, end_date: '2026-07-01' }, today),
  'active'
);

// 14. isSubscriptionActive
assert.strictEqual(isSubscriptionActive({ status: 'active', end_date: '2026-07-01' }, today), true);
assert.strictEqual(isSubscriptionActive({ status: 'active', is_frozen: 1, end_date: '2026-07-01' }, today), false);
assert.strictEqual(isSubscriptionActive({ status: 'active', end_date: '2026-05-01' }, today), false);
assert.strictEqual(isSubscriptionActive(null, today), false);

// 15. isSubscriptionFrozen
assert.strictEqual(isSubscriptionFrozen({ status: 'frozen' }), true);
assert.strictEqual(isSubscriptionFrozen({ is_frozen: 1 }), true);
assert.strictEqual(isSubscriptionFrozen({ status: 'active', is_frozen: 0 }), false);
assert.strictEqual(isSubscriptionFrozen(null), false);

// 16. isSubscriptionExpired
assert.strictEqual(isSubscriptionExpired({ status: 'expired' }, today), true);
assert.strictEqual(isSubscriptionExpired({ status: 'active', end_date: '2026-05-01' }, today), true);
assert.strictEqual(isSubscriptionExpired({ status: 'active', end_date: '2026-07-01' }, today), false);
assert.strictEqual(isSubscriptionExpired({ status: 'frozen', end_date: '2026-05-01' }, today), false);
assert.strictEqual(isSubscriptionExpired(null, today), false);

console.log('OK 6.5');
