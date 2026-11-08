'use strict';

const assert = require('assert');
const {
  calculatePlanPricing,
  parseSettlementAmount,
  allocateDebtSettlement,
  calculateTotalRemainingDebt,
  calculateNetProfit
} = require('../../../electron/domain/money');
const {
  formatClientCode,
  extractMaxCodeNumber,
  generateSequentialCode
} = require('../../../electron/domain/clientCode');

// ==========================================
// 1. calculatePlanPricing (>= 12 asserts)
// ==========================================
// 1. Full payment
assert.deepStrictEqual(calculatePlanPricing({ price: 200, paidAmount: 200 }), { planPrice: 200, paidAmount: 200, remainingAmount: 0 });
// 2. Partial payment
assert.deepStrictEqual(calculatePlanPricing({ price: 200, paidAmount: 150 }), { planPrice: 200, paidAmount: 150, remainingAmount: 50 });
// 3. Zero payment
assert.deepStrictEqual(calculatePlanPricing({ price: 200, paidAmount: 0 }), { planPrice: 200, paidAmount: 0, remainingAmount: 200 });
// 4. Overpayment clamp to 0
assert.deepStrictEqual(calculatePlanPricing({ price: 200, paidAmount: 250 }), { planPrice: 200, paidAmount: 250, remainingAmount: 0 });
// 5. Default paidAmount defaults to price
assert.deepStrictEqual(calculatePlanPricing({ price: 300 }), { planPrice: 300, paidAmount: 300, remainingAmount: 0 });
// 6. planPrice fallback when price is missing
assert.deepStrictEqual(calculatePlanPricing({ planPrice: 500, paidAmount: 200 }), { planPrice: 500, paidAmount: 200, remainingAmount: 300 });
// 7. defaultPrice fallback when both price and planPrice are missing
assert.deepStrictEqual(calculatePlanPricing({ defaultPrice: 150, paidAmount: 50 }), { planPrice: 150, paidAmount: 50, remainingAmount: 100 });
// 8. Decimal precision in calculation
assert.deepStrictEqual(calculatePlanPricing({ price: 99.99, paidAmount: 33.33 }), { planPrice: 99.99, paidAmount: 33.33, remainingAmount: 66.66 });
// 9. Decimal small difference
assert.deepStrictEqual(calculatePlanPricing({ price: 100, paidAmount: 99.95 }), { planPrice: 100, paidAmount: 99.95, remainingAmount: 0.05 });
// 10. String numbers converted to Number
assert.deepStrictEqual(calculatePlanPricing({ price: '450', paidAmount: '200' }), { planPrice: 450, paidAmount: 200, remainingAmount: 250 });
// 11. Zero price
assert.deepStrictEqual(calculatePlanPricing({ price: 0, paidAmount: 0 }), { planPrice: 0, paidAmount: 0, remainingAmount: 0 });
// 12. Empty options fallback to 0
assert.deepStrictEqual(calculatePlanPricing({}), { planPrice: 0, paidAmount: 0, remainingAmount: 0 });
// 13. Priority: price overrides planPrice and defaultPrice
assert.deepStrictEqual(calculatePlanPricing({ price: 100, planPrice: 200, defaultPrice: 300 }), { planPrice: 100, paidAmount: 100, remainingAmount: 0 });

// ==========================================
// 2. parseSettlementAmount (>= 12 asserts)
// ==========================================
assert.strictEqual(parseSettlementAmount(100), 100);
assert.strictEqual(parseSettlementAmount('100'), 100);
assert.strictEqual(parseSettlementAmount(100.5), 100.5);
assert.strictEqual(parseSettlementAmount('100.55'), 100.55);
assert.strictEqual(parseSettlementAmount('100.555'), 100.56);
assert.strictEqual(parseSettlementAmount(0), 0);
assert.strictEqual(parseSettlementAmount('0'), 0);
assert.strictEqual(parseSettlementAmount(null), 0);
assert.strictEqual(parseSettlementAmount(undefined), 0);
assert.strictEqual(parseSettlementAmount(''), 0);
assert.strictEqual(parseSettlementAmount('abc'), 0);
assert.strictEqual(parseSettlementAmount(1234.5), 1234.5);
assert.strictEqual(parseSettlementAmount('  250.75  '), 250.75);

// ==========================================
// 3. allocateDebtSettlement (>= 12 asserts)
// ==========================================
// 1. Single sub exact payment
{
  const r = allocateDebtSettlement([{ id: 1, remaining_amount: 100, paid_amount: 50 }], 100);
  assert.strictEqual(r.amountLeftToApply, 0);
  assert.strictEqual(r.updates.length, 1);
  assert.deepStrictEqual(r.updates[0], { id: 1, subscriptionId: 1, deduction: 100, newRemaining: 0, newPaid: 150 });
}
// 2. Single sub partial payment
{
  const r = allocateDebtSettlement([{ id: 1, remaining_amount: 100, paid_amount: 50 }], 40);
  assert.strictEqual(r.amountLeftToApply, 0);
  assert.deepStrictEqual(r.updates[0], { id: 1, subscriptionId: 1, deduction: 40, newRemaining: 60, newPaid: 90 });
}
// 3. Multiple subs fully paid
{
  const subs = [
    { id: 1, remaining_amount: 50, paid_amount: 100 },
    { id: 2, remaining_amount: 80, paid_amount: 20 }
  ];
  const r = allocateDebtSettlement(subs, 130);
  assert.strictEqual(r.amountLeftToApply, 0);
  assert.strictEqual(r.updates.length, 2);
  assert.deepStrictEqual(r.updates[0], { id: 1, subscriptionId: 1, deduction: 50, newRemaining: 0, newPaid: 150 });
  assert.deepStrictEqual(r.updates[1], { id: 2, subscriptionId: 2, deduction: 80, newRemaining: 0, newPaid: 100 });
}
// 4. Multiple subs partially covered
{
  const subs = [
    { id: 1, remaining_amount: 50, paid_amount: 100 },
    { id: 2, remaining_amount: 80, paid_amount: 20 }
  ];
  const r = allocateDebtSettlement(subs, 70);
  assert.strictEqual(r.amountLeftToApply, 0);
  assert.deepStrictEqual(r.updates[0], { id: 1, subscriptionId: 1, deduction: 50, newRemaining: 0, newPaid: 150 });
  assert.deepStrictEqual(r.updates[1], { id: 2, subscriptionId: 2, deduction: 20, newRemaining: 60, newPaid: 40 });
}
// 5. Amount left over when amount exceeds total remaining
{
  const subs = [{ id: 1, remaining_amount: 50, paid_amount: 50 }];
  const r = allocateDebtSettlement(subs, 80);
  assert.strictEqual(r.amountLeftToApply, 30);
  assert.deepStrictEqual(r.updates[0], { id: 1, subscriptionId: 1, deduction: 50, newRemaining: 0, newPaid: 100 });
}
// 6. Zero amount applied
{
  const subs = [{ id: 1, remaining_amount: 50, paid_amount: 50 }];
  const r = allocateDebtSettlement(subs, 0);
  assert.strictEqual(r.amountLeftToApply, 0);
  assert.strictEqual(r.updates.length, 0);
}
// 7. Empty subs array
{
  const r = allocateDebtSettlement([], 50);
  assert.strictEqual(r.amountLeftToApply, 50);
  assert.strictEqual(r.updates.length, 0);
}
// 8. Decimals precision in settlement
{
  const subs = [{ id: 1, remaining_amount: 33.33, paid_amount: 66.67 }];
  const r = allocateDebtSettlement(subs, 11.11);
  assert.strictEqual(r.amountLeftToApply, 0);
  assert.deepStrictEqual(r.updates[0], { id: 1, subscriptionId: 1, deduction: 11.11, newRemaining: 22.22, newPaid: 77.78 });
}
// 9. Three subscriptions in sequence
{
  const subs = [
    { id: 10, remaining_amount: 20, paid_amount: 0 },
    { id: 11, remaining_amount: 30, paid_amount: 0 },
    { id: 12, remaining_amount: 40, paid_amount: 0 }
  ];
  const r = allocateDebtSettlement(subs, 45);
  assert.strictEqual(r.amountLeftToApply, 0);
  assert.strictEqual(r.updates.length, 2);
  assert.deepStrictEqual(r.updates[0], { id: 10, subscriptionId: 10, deduction: 20, newRemaining: 0, newPaid: 20 });
  assert.deepStrictEqual(r.updates[1], { id: 11, subscriptionId: 11, deduction: 25, newRemaining: 5, newPaid: 25 });
}
// 10. Sub with 0 remaining is skipped
{
  const subs = [
    { id: 1, remaining_amount: 0, paid_amount: 100 },
    { id: 2, remaining_amount: 50, paid_amount: 50 }
  ];
  const r = allocateDebtSettlement(subs, 30);
  assert.strictEqual(r.amountLeftToApply, 0);
  assert.strictEqual(r.updates.length, 2);
  assert.deepStrictEqual(r.updates[0], { id: 1, subscriptionId: 1, deduction: 0, newRemaining: 0, newPaid: 100 });
  assert.deepStrictEqual(r.updates[1], { id: 2, subscriptionId: 2, deduction: 30, newRemaining: 20, newPaid: 80 });
}
// 11. String amount converted properly
{
  const subs = [{ id: 1, remaining_amount: 100, paid_amount: 0 }];
  const r = allocateDebtSettlement(subs, '75.50');
  assert.strictEqual(r.amountLeftToApply, 0);
  assert.deepStrictEqual(r.updates[0], { id: 1, subscriptionId: 1, deduction: 75.5, newRemaining: 24.5, newPaid: 75.5 });
}
// 12. Non-array subs handled gracefully
{
  const r = allocateDebtSettlement(null, 50);
  assert.strictEqual(r.amountLeftToApply, 50);
  assert.strictEqual(r.updates.length, 0);
}

// ==========================================
// 4. calculateTotalRemainingDebt (>= 12 asserts)
// ==========================================
assert.strictEqual(calculateTotalRemainingDebt([]), 0);
assert.strictEqual(calculateTotalRemainingDebt(null), 0);
assert.strictEqual(calculateTotalRemainingDebt([{ remaining_amount: 100 }]), 100);
assert.strictEqual(calculateTotalRemainingDebt([{ remaining_amount: 50 }, { remaining_amount: 50 }]), 100);
assert.strictEqual(calculateTotalRemainingDebt([{ remaining_amount: 33.33 }, { remaining_amount: 66.67 }]), 100);
assert.strictEqual(calculateTotalRemainingDebt([{ remaining_amount: 0 }, { remaining_amount: 0 }]), 0);
assert.strictEqual(calculateTotalRemainingDebt([{ remaining_amount: '120.50' }, { remaining_amount: '79.50' }]), 200);
assert.strictEqual(calculateTotalRemainingDebt([{ remaining_amount: 10.05 }, { remaining_amount: 20.05 }]), 30.1);
assert.strictEqual(calculateTotalRemainingDebt([{}, { remaining_amount: 40 }]), 40);
assert.strictEqual(calculateTotalRemainingDebt([{ remaining_amount: 1000 }, { remaining_amount: 2500 }]), 3500);
assert.strictEqual(calculateTotalRemainingDebt([{ remaining_amount: 0.01 }, { remaining_amount: 0.02 }]), 0.03);
assert.strictEqual(calculateTotalRemainingDebt(undefined), 0);

// ==========================================
// 5. clientCode tests
// ==========================================
assert.strictEqual(formatClientCode(1), 'AG-0001');
assert.strictEqual(formatClientCode(42), 'AG-0042');
assert.strictEqual(formatClientCode(9999), 'AG-9999');
assert.strictEqual(formatClientCode(10000), 'AG-10000');

assert.strictEqual(extractMaxCodeNumber([]), 0);
assert.strictEqual(extractMaxCodeNumber([{ client_code: 'AG-0005' }, { client_code: 'AG-0012' }]), 12);
assert.strictEqual(extractMaxCodeNumber(['AG-0001', 'AG-0099', 'AG-0003']), 99);
assert.strictEqual(extractMaxCodeNumber([{ client_code: 'INVALID' }]), 0);
assert.strictEqual(extractMaxCodeNumber([{ client_code: null }, { client_code: '' }]), 0);

assert.strictEqual(generateSequentialCode([{ client_code: 'AG-0001' }]), 'AG-0002');
assert.strictEqual(generateSequentialCode([], (code) => code === 'AG-0001'), 'AG-0002');

console.log('OK 5.3');
