'use strict';

const { withTransaction } = require('../core/db/transaction');
const {
  calculateSubscriptionPeriod,
  determineInitialStatus
} = require('../domain/subscriptionRules');
const { calculateSubscriptionPricing } = require('../domain/money');
const { syncAllSubscriptionStatuses } = require('./subscriptionSync.service');

function createSubscriptionsService(deps = {}) {
  const { db, repos, clock, subscriptionSyncService } = deps;

  function getTodayStr() {
    if (clock && typeof clock.today === 'function') {
      return clock.today();
    }
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function runSync() {
    if (subscriptionSyncService && typeof subscriptionSyncService.syncAllSubscriptionStatuses === 'function') {
      subscriptionSyncService.syncAllSubscriptionStatuses(db);
    } else if (db && typeof db.syncAllSubscriptionStatuses === 'function') {
      db.syncAllSubscriptionStatuses(db);
    } else {
      syncAllSubscriptionStatuses(db);
    }
  }

  async function create(args = {}) {
    try {
      const {
        client_id,
        package_id,
        plan_id,
        start_date,
        price,
        planPrice,
        paid_amount,
        paidAmount,
        note
      } = args;

      const chosenPkgId = package_id || plan_id;
      const pkg = repos.subscriptions.findPackageOrPlan(chosenPkgId);
      if (!pkg) return { error: 'Package not found' };

      const durationDays = pkg.duration_days || 30;
      const pricing = calculateSubscriptionPricing({
        price,
        planPrice,
        defaultPrice: pkg.default_price ?? pkg.price,
        paidAmount,
        paid_amount
      });
      const subPrice = pricing.price;
      const amountPaid = pricing.paidAmount;
      const remainingAmount = pricing.remainingAmount;

      const today = getTodayStr();
      const startDate = start_date || today;
      const { endDate } = calculateSubscriptionPeriod({ startDate, durationDays });
      const initialStatus = determineInitialStatus(endDate, today);

      const subId = withTransaction(db, () => {
        if (startDate <= today) {
          repos.subscriptions.expireActiveSubscriptions(client_id);
        }

        const res = repos.subscriptions.insertSubscription({
          clientId: client_id,
          packageId: chosenPkgId,
          planId: chosenPkgId,
          startDate,
          endDate,
          durationDays,
          price: subPrice,
          paidAmount: amountPaid,
          remainingAmount,
          status: initialStatus
        });

        const newSubId = res.lastInsertRowid;

        repos.subscriptions.updateClientOnCreate(client_id, startDate, endDate);

        repos.subscriptions.insertPayment({
          clientId: client_id,
          subscriptionId: newSubId,
          amount: amountPaid,
          type: 'subscription',
          note: note || `Subscription: ${pkg.title}`
        });

        repos.subscriptions.insertTransaction({
          clientId: client_id,
          subscriptionId: newSubId,
          type: 'INCOME',
          amount: amountPaid,
          category: 'MEMBERSHIP',
          notes: note || `Subscription: ${pkg.title}`
        });

        return newSubId;
      });

      runSync();

      return {
        success: true,
        subscription_id: subId,
        start_date: startDate,
        end_date: endDate,
        duration_days: durationDays,
        price: subPrice,
        paid_amount: amountPaid,
        remaining_amount: remainingAmount,
        status: initialStatus
      };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    create
  };
}

module.exports = { createSubscriptionsService };
