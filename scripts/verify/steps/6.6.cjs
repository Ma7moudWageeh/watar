'use strict';

const assert = require('assert');
const {
  normalizeMoney,
  calculateSubscriptionPricing,
  calculateSubscriptionDebtDelta,
  calculateAggregateDebt
} = require('../../../electron/domain/money');

// 1. normalizeMoney: number
assert.strictEqual(normalizeMoney(100), 100);

// 2. normalizeMoney: string float
assert.strictEqual(normalizeMoney('150.55'), 150.55);

// 3. normalizeMoney: negative clamped to 0
assert.strictEqual(normalizeMoney(-50), 0);

// 4. normalizeMoney: null / undefined / empty string -> 0
assert.strictEqual(normalizeMoney(null), 0);
assert.strictEqual(normalizeMoney(undefined), 0);
assert.strictEqual(normalizeMoney(''), 0);

// 5. normalizeMoney: invalid string -> 0
assert.strictEqual(normalizeMoney('invalid'), 0);

// 6. calculateSubscriptionPricing: full payment
assert.deepStrictEqual(
  calculateSubscriptionPricing({ price: 300, paidAmount: 300 }),
  { price: 300, subPrice: 300, paidAmount: 300, amountPaid: 300, remainingAmount: 0 }
);

// 7. calculateSubscriptionPricing: partial payment
assert.deepStrictEqual(
  calculateSubscriptionPricing({ price: 300, paidAmount: 200 }),
  { price: 300, subPrice: 300, paidAmount: 200, amountPaid: 200, remainingAmount: 100 }
);

// 8. calculateSubscriptionPricing: zero payment
assert.deepStrictEqual(
  calculateSubscriptionPricing({ price: 300, paidAmount: 0 }),
  { price: 300, subPrice: 300, paidAmount: 0, amountPaid: 0, remainingAmount: 300 }
);

// 9. calculateSubscriptionPricing: overpayment clamps remaining to 0
assert.deepStrictEqual(
  calculateSubscriptionPricing({ price: 300, paidAmount: 400 }),
  { price: 300, subPrice: 300, paidAmount: 400, amountPaid: 400, remainingAmount: 0 }
);

// 10. calculateSubscriptionPricing: unpaid defaults to subPrice
assert.deepStrictEqual(
  calculateSubscriptionPricing({ price: 500 }),
  { price: 500, subPrice: 500, paidAmount: 500, amountPaid: 500, remainingAmount: 0 }
);

// 11. calculateSubscriptionPricing: priority chain: price > planPrice > defaultPrice > currentPrice
assert.strictEqual(
  calculateSubscriptionPricing({ price: 100, planPrice: 200, defaultPrice: 300, currentPrice: 400 }).price,
  100
);
assert.strictEqual(
  calculateSubscriptionPricing({ planPrice: 200, defaultPrice: 300, currentPrice: 400 }).price,
  200
);
assert.strictEqual(
  calculateSubscriptionPricing({ defaultPrice: 300, currentPrice: 400 }).price,
  300
);
assert.strictEqual(
  calculateSubscriptionPricing({ currentPrice: 400 }).price,
  400
);

// 12. calculateSubscriptionDebtDelta: adding debt
assert.strictEqual(
  calculateSubscriptionDebtDelta({ oldRemaining: 0, newRemaining: 150 }),
  150
);

// 13. calculateSubscriptionDebtDelta: reducing debt
assert.strictEqual(
  calculateSubscriptionDebtDelta({ oldRemaining: 150, newRemaining: 50 }),
  -100
);

// 14. calculateSubscriptionDebtDelta: deleting sub with debt
assert.strictEqual(
  calculateSubscriptionDebtDelta({ oldRemaining: 200, newRemaining: 0 }),
  -200
);

// 15. calculateAggregateDebt: sum of multiple subs
assert.strictEqual(
  calculateAggregateDebt([
    { remaining_amount: 100 },
    { remaining_amount: 50.5 },
    { remaining_amount: 0 }
  ]),
  150.5
);

// 16. calculateAggregateDebt: handles empty array
assert.strictEqual(calculateAggregateDebt([]), 0);

// 17. calculateAggregateDebt: handles non-array
assert.strictEqual(calculateAggregateDebt(null), 0);

console.log('OK 6.6');
