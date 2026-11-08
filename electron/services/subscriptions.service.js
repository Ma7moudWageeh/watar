'use strict';

const { withTransaction } = require('../core/db/transaction');
const {
  calculateSubscriptionPeriod,
  calculateRenewalPeriod,
  determineInitialStatus,
  validateFreezeEligibility,
  calculateFreeze,
  validateUnfreezeEligibility,
  calculateUnfreeze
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

  async function renew(args = {}) {
    try {
      runSync();

      const {
        client_id,
        package_id,
        start_date,
        price,
        paid_amount,
        note,
        stack_after_current,
        stackAfterCurrent
      } = args;

      const pkg = repos.subscriptions.getPackageById(package_id) || repos.subscriptions.getPlanById(package_id);
      if (!pkg) return { error: 'Package not found' };

      const durationDays = pkg.duration_days || 30;
      const pricing = calculateSubscriptionPricing({
        price,
        defaultPrice: pkg.default_price || pkg.price || 0,
        paid_amount
      });
      const subPrice = pricing.price;
      const amountPaid = pricing.paidAmount;
      const remainingAmount = pricing.remainingAmount;
      const today = getTodayStr();

      const latestSub = repos.subscriptions.getLatestByClient(client_id);
      const shouldStack = (stack_after_current !== undefined
        ? Boolean(stack_after_current)
        : (stackAfterCurrent !== undefined ? Boolean(stackAfterCurrent) : true));

      const { startDate: startDateStr, endDate: endDateStr } = calculateRenewalPeriod({
        latestSubEndDate: latestSub ? latestSub.end_date : null,
        requestedStartDate: start_date,
        durationDays,
        today,
        shouldStack
      });

      const subId = withTransaction(db, () => {
        if (startDateStr <= today) {
          repos.subscriptions.expireActiveSubscriptions(client_id);
        }

        const res = repos.subscriptions.insertSubscription({
          clientId: client_id,
          packageId: package_id,
          startDate: startDateStr,
          endDate: endDateStr,
          durationDays,
          price: subPrice,
          paidAmount: amountPaid,
          remainingAmount,
          status: 'active'
        });

        const newSubId = res.lastInsertRowid;

        repos.subscriptions.updateClientOnRenew(client_id, endDateStr);

        repos.subscriptions.insertPayment({
          clientId: client_id,
          subscriptionId: newSubId,
          amount: amountPaid,
          type: 'renewal',
          note: note || `Renewal: ${pkg.title}`
        });

        repos.subscriptions.insertTransaction({
          clientId: client_id,
          subscriptionId: newSubId,
          type: 'INCOME',
          amount: amountPaid,
          category: 'MEMBERSHIP',
          notes: note || `Renewal: ${pkg.title}`
        });

        return newSubId;
      });

      runSync();

      return {
        success: true,
        subscription_id: subId,
        start_date: startDateStr,
        end_date: endDateStr,
        duration_days: durationDays,
        price: subPrice,
        paid_amount: amountPaid,
        remaining_amount: remainingAmount
      };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function freeze(args = {}) {
    try {
      const {
        subscription_id,
        subscriptionId,
        clientId,
        reason,
        mode = 'indefinite',
        freeze_days
      } = args;

      const subId = subscription_id || subscriptionId;
      const sub = repos.subscriptions.getById(subId);
      if (!sub) return { error: 'Subscription not found' };

      const eligibility = validateFreezeEligibility(sub.status);
      if (!eligibility.allowed) {
        return { error: eligibility.error };
      }

      const targetClientId = clientId || sub.client_id;
      const today = getTodayStr();
      const freezeReason = reason || null;

      const freezeData = calculateFreeze({
        mode,
        freezeDays: freeze_days,
        freezeDate: today,
        currentEndDate: sub.end_date
      });

      const result = withTransaction(db, () => {
        repos.subscriptions.updateSubscriptionFreeze(subId, {
          freezeDate: freezeData.freezeDate,
          frozenOn: freezeData.freezeDate,
          freezeReason,
          freezeMode: freezeData.freezeMode,
          freezeEndDate: freezeData.freezeEndDate
        });

        repos.subscriptions.updateClientOnFreeze(targetClientId);

        if (freezeData.freezeMode === 'timed') {
          return {
            frozen_on: today,
            freeze_mode: 'timed',
            freeze_end_date: freezeData.freezeEndDate,
            end_date: sub.end_date
          };
        }
        return {
          frozen_on: today,
          freeze_mode: 'indefinite',
          end_date: sub.end_date
        };
      });

      runSync();

      return { success: true, ...result };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function unfreeze(args = {}) {
    try {
      const {
        subscription_id,
        subscriptionId,
        clientId
      } = args;

      const subId = subscription_id || subscriptionId;
      const sub = repos.subscriptions.getById(subId);
      if (!sub) return { error: 'Subscription not found' };

      const eligibility = validateUnfreezeEligibility(sub.status);
      if (!eligibility.allowed) {
        return { error: eligibility.error };
      }

      const targetClientId = clientId || sub.client_id;
      const today = getTodayStr();

      const unfreezeData = calculateUnfreeze({ sub, today });

      const result = withTransaction(db, () => {
        repos.subscriptions.updateSubscriptionUnfreeze(subId, {
          endDate: unfreezeData.endDate,
          totalFrozenDays: unfreezeData.totalFrozenDays
        });

        repos.subscriptions.updateClientOnUnfreeze(targetClientId, unfreezeData.endDate);

        return {
          end_date: unfreezeData.endDate,
          added_days: unfreezeData.daysElapsed
        };
      });

      runSync();

      return { success: true, ...result };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function checkIn(args = {}) {
    try {
      runSync();

      const q = typeof args === 'object' && args !== null ? args.query : args;
      if (!q) return { status: 'NOT_FOUND' };

      const client = repos.subscriptions.findClientForCheckin(q);
      if (!client) {
        return { success: true, status: 'NOT_FOUND' };
      }

      const frozenSub = repos.subscriptions.getFrozenByClient(client.id);
      if (frozenSub) {
        return {
          success: true,
          client,
          subscription: { ...frozenSub, status: 'frozen' },
          status: 'FROZEN'
        };
      }

      const activeSub = repos.subscriptions.getActiveByClient(client.id);
      if (!activeSub) {
        const lastSub = repos.subscriptions.getLatestByClient(client.id);
        return {
          success: false,
          status: 'EXPIRED',
          message: 'Subscription Expired',
          client,
          subscription: lastSub || null
        };
      }

      try {
        if (repos.checkins && typeof repos.checkins.insertCheckin === 'function') {
          repos.checkins.insertCheckin(client.id, 'Regular checkin');
        }
      } catch (e) {}

      return {
        success: true,
        client,
        subscription: { ...activeSub, status: 'active' },
        status: 'VALID'
      };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function createCheckin(args = {}) {
    try {
      const { clientId, notes } = args;
      if (repos.checkins && typeof repos.checkins.insertCheckin === 'function') {
        repos.checkins.insertCheckin(clientId, notes || 'Regular checkin');
      }
      runSync();
      return { success: true };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    create,
    renew,
    freeze,
    unfreeze,
    checkIn,
    createCheckin
  };
}

module.exports = { createSubscriptionsService };
