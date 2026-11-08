'use strict';

function calculatePlanPricing(opts = {}) {
  const { price, planPrice, defaultPrice, paidAmount } = opts;
  const resolvedPrice = Number(price ?? planPrice ?? defaultPrice ?? 0);
  const resolvedPaid = Number(paidAmount ?? resolvedPrice);
  const remainingAmount = Math.max(0, Number((resolvedPrice - resolvedPaid).toFixed(2)));
  return {
    planPrice: resolvedPrice,
    paidAmount: resolvedPaid,
    remainingAmount
  };
}

function parseSettlementAmount(amount) {
  const clean = Number(parseFloat(amount || 0).toFixed(2));
  return isNaN(clean) ? 0 : clean;
}

function allocateDebtSettlement(unpaidSubs, amountToApply) {
  let amountLeftToApply = parseSettlementAmount(amountToApply);
  const updates = [];
  if (Array.isArray(unpaidSubs)) {
    for (const sub of unpaidSubs) {
      if (amountLeftToApply <= 0) break;
      const currentSubRemaining = Number(sub.remaining_amount || 0);
      const deduction = Math.min(currentSubRemaining, amountLeftToApply);
      const newRemaining = Math.max(0, Number((currentSubRemaining - deduction).toFixed(2)));
      const newPaid = Number((Number(sub.paid_amount || 0) + deduction).toFixed(2));
      amountLeftToApply = Number((amountLeftToApply - deduction).toFixed(2));
      updates.push({
        id: sub.id,
        subscriptionId: sub.id,
        deduction,
        newRemaining,
        newPaid
      });
    }
  }
  return {
    updates,
    amountLeftToApply
  };
}

function calculateTotalRemainingDebt(subscriptions) {
  if (!Array.isArray(subscriptions)) return 0;
  const sum = subscriptions.reduce((acc, sub) => acc + Number(sub.remaining_amount || 0), 0);
  return Number(sum.toFixed(2));
}

function calculateNetProfit(revenue, expenses) {
  return Number(revenue || 0) - Number(expenses || 0);
}

function normalizeMoney(val) {
  if (val === undefined || val === null || val === '') return 0;
  const num = Number(parseFloat(val).toFixed(2));
  return isNaN(num) ? 0 : Math.max(0, num);
}

function calculateSubscriptionPricing(opts = {}) {
  const {
    price,
    planPrice,
    defaultPrice,
    currentPrice,
    paidAmount,
    paid_amount,
    currentPaid
  } = opts;

  let rawPrice = 0;
  if (price !== undefined && price !== '') {
    rawPrice = price;
  } else if (planPrice !== undefined && planPrice !== '') {
    rawPrice = planPrice;
  } else if (defaultPrice !== undefined && defaultPrice !== '') {
    rawPrice = defaultPrice;
  } else if (currentPrice !== undefined && currentPrice !== '') {
    rawPrice = currentPrice;
  }
  const subPrice = normalizeMoney(rawPrice);

  let rawPaid;
  if (paidAmount !== undefined && paidAmount !== '') {
    rawPaid = paidAmount;
  } else if (paid_amount !== undefined && paid_amount !== '') {
    rawPaid = paid_amount;
  } else if (currentPaid !== undefined && currentPaid !== '') {
    rawPaid = currentPaid;
  } else {
    rawPaid = subPrice;
  }
  const amountPaid = normalizeMoney(rawPaid);

  const remainingAmount = Math.max(0, Number((subPrice - amountPaid).toFixed(2)));

  return {
    price: subPrice,
    subPrice,
    paidAmount: amountPaid,
    amountPaid,
    remainingAmount
  };
}

function calculateSubscriptionDebtDelta({ oldRemaining = 0, newRemaining = 0 } = {}) {
  const oldVal = Number(oldRemaining) || 0;
  const newVal = Number(newRemaining) || 0;
  return Number((newVal - oldVal).toFixed(2));
}

function calculateAggregateDebt(subscriptions) {
  if (!Array.isArray(subscriptions)) return 0;
  const sum = subscriptions.reduce((acc, sub) => acc + (Number(sub?.remaining_amount) || 0), 0);
  return Math.max(0, Number(sum.toFixed(2)));
}

module.exports = {
  calculatePlanPricing,
  parseSettlementAmount,
  allocateDebtSettlement,
  calculateTotalRemainingDebt,
  calculateNetProfit,
  normalizeMoney,
  calculateSubscriptionPricing,
  calculateSubscriptionDebtDelta,
  calculateAggregateDebt
};
