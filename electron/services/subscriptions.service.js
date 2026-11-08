'use strict';

const { withTransaction } = require('../core/db/transaction');
const {
  calculateSubscriptionPeriod,
  calculateRenewalPeriod,
  calculateUpdatedPeriod,
  determineInitialStatus,
  determineUpdatedStatus,
  validateFreezeEligibility,
  calculateFreeze,
  validateUnfreezeEligibility,
  calculateUnfreeze
} = require('../domain/subscriptionRules');
const { calculateSubscriptionPricing } = require('../domain/money');
const { canDeleteSubscription } = require('../domain/permissions');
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
      const today = (clock && typeof clock.now === 'function' ? clock.now() : new Date()).toISOString().split('T')[0];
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
      const today = (clock && typeof clock.now === 'function' ? clock.now() : new Date()).toISOString().split('T')[0];

      const result = withTransaction(db, () => {
        let unfreezeRes;
        if (subscriptionSyncService && typeof subscriptionSyncService.unfreezeSubscriptionRecord === 'function') {
          unfreezeRes = subscriptionSyncService.unfreezeSubscriptionRecord(db, sub, today);
        } else if (db && typeof db.unfreezeSubscriptionRecord === 'function') {
          unfreezeRes = db.unfreezeSubscriptionRecord(db, sub, today);
        } else {
          const { unfreezeSubscriptionRecord: unfreezeRec } = require('./subscriptionSync.service');
          unfreezeRes = unfreezeRec(db, sub, today);
        }

        repos.subscriptions.updateClientOnUnfreeze(targetClientId, unfreezeRes.end_date);

        return unfreezeRes;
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

  async function getHistory(args = {}) {
    runSync();
    try {
      const clientId = typeof args === 'object' && args !== null ? (args.client_id || args.clientId) : args;
      const history = repos.subscriptions.listHistoryByClient(clientId);
      return { success: true, history };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function update(args = {}) {
    try {
      const {
        subscriptionId,
        subscription_id,
        id,
        clientId,
        client_id,
        package_id,
        plan_id,
        planId,
        price,
        paidAmount,
        paid_amount,
        startDate,
        start_date,
        endDate,
        end_date,
        note
      } = (args && typeof args === 'object') ? args : {};

      const subId = subscriptionId || subscription_id || id;
      if (!subId) {
        return { success: false, error: 'Subscription ID is required' };
      }

      const sub = repos.subscriptions.getById(subId);
      if (!sub) {
        return { success: false, error: 'Subscription not found' };
      }

      const targetClientId = clientId || client_id || sub.client_id;
      const chosenPkgId = package_id || plan_id || planId || sub.package_id;
      const pkg = chosenPkgId ? repos.subscriptions.findPackageOrPlan(chosenPkgId) : null;

      const newStartDate = startDate || start_date || sub.start_date;
      const newEndDate = endDate || end_date || sub.end_date;

      const pricing = calculateSubscriptionPricing({
        price,
        currentPrice: sub.price,
        paidAmount,
        paid_amount,
        currentPaid: sub.paid_amount
      });
      const cleanPrice = pricing.price;
      const cleanPaid = pricing.paidAmount;
      const remainingAmount = pricing.remainingAmount;

      const today = getTodayStr();
      const computedStatus = determineUpdatedStatus({
        currentStatus: sub.status,
        newEndDate,
        today
      });

      const period = calculateUpdatedPeriod({
        startDate: newStartDate,
        endDate: newEndDate,
        fallbackDurationDays: pkg?.duration_days || sub.duration_days || 30
      });
      const durationDays = period.durationDays;

      withTransaction(db, () => {
        repos.subscriptions.updateSubscription(subId, {
          packageId: chosenPkgId,
          planId: chosenPkgId,
          startDate: newStartDate,
          endDate: newEndDate,
          durationDays,
          price: cleanPrice,
          paidAmount: cleanPaid,
          remainingAmount,
          status: computedStatus
        });

        const pkgTitle = pkg ? pkg.title : (sub.package_title || 'Subscription');

        const payment = repos.subscriptions.findLatestPaymentBySub(subId);
        if (payment) {
          repos.subscriptions.updatePayment(payment.id, {
            amount: cleanPaid,
            note: note || (pkg ? `Subscription: ${pkg.title}` : null)
          });
        } else if (cleanPaid > 0) {
          repos.subscriptions.insertPayment({
            clientId: targetClientId,
            subscriptionId: subId,
            amount: cleanPaid,
            type: 'subscription',
            note: note || `Subscription: ${pkgTitle}`
          });
        }

        const tx = repos.subscriptions.findLatestTransactionBySub(subId);
        if (tx) {
          repos.subscriptions.updateTransaction(tx.id, {
            amount: cleanPaid,
            notes: note || (pkg ? `Subscription: ${pkg.title}` : null)
          });
        } else {
          const fallbackTx = repos.subscriptions.findLatestTransactionByClientAndAmount(targetClientId, sub.paid_amount);
          if (fallbackTx) {
            repos.subscriptions.updateTransaction(fallbackTx.id, {
              amount: cleanPaid,
              subscriptionId: subId,
              notes: note || (pkg ? `Subscription: ${pkg.title}` : null)
            });
          } else if (cleanPaid > 0) {
            repos.subscriptions.insertTransaction({
              clientId: targetClientId,
              subscriptionId: subId,
              type: 'INCOME',
              amount: cleanPaid,
              category: 'MEMBERSHIP',
              notes: note || `Subscription: ${pkgTitle}`
            });
          }
        }

        const newDebt = repos.subscriptions.getRemainingDebt(targetClientId);

        const frozenSub = repos.subscriptions.getFrozenByClient(targetClientId);
        if (frozenSub) {
          repos.subscriptions.updateClientOnSubscription(targetClientId, {
            startDate: frozenSub.start_date,
            endDate: frozenSub.end_date,
            status: 'frozen',
            isFrozen: 1,
            remainingDebt: newDebt
          });
        } else {
          const activeSub = repos.subscriptions.getActiveByClient(targetClientId);
          if (activeSub) {
            repos.subscriptions.updateClientOnSubscription(targetClientId, {
              startDate: activeSub.start_date,
              endDate: activeSub.end_date,
              status: 'active',
              isFrozen: 0,
              remainingDebt: newDebt
            });
          } else {
            const latestSub = repos.subscriptions.getLatestByClient(targetClientId);
            if (latestSub) {
              const subStatus = (latestSub.end_date && latestSub.end_date < today) ? 'expired' : 'active';
              repos.subscriptions.updateClientOnSubscription(targetClientId, {
                startDate: latestSub.start_date,
                endDate: latestSub.end_date,
                status: subStatus,
                isFrozen: 0,
                remainingDebt: newDebt
              });
            } else {
              repos.subscriptions.updateClientOnSubscription(targetClientId, {
                startDate: null,
                endDate: null,
                status: 'active',
                isFrozen: 0,
                remainingDebt: newDebt
              });
            }
          }
        }

        return true;
      });

      runSync();

      return {
        success: true,
        subscription_id: subId,
        remaining_amount: remainingAmount
      };
    } catch (err) {
      console.error('[subscriptions:update] Error updating subscription:', err.message);
      return { success: false, error: err.message };
    }
  }

  async function deleteSubscription(args = {}) {
    try {
      const {
        clientId,
        client_id,
        subscriptionId,
        subscription_id,
        id,
        userRole,
        role
      } = (args && typeof args === 'object') ? args : {};

      const subId = subscriptionId || id || subscription_id;
      if (!subId) return { success: false, error: 'Subscription ID is required' };

      const effectiveRole = (userRole || role || '').toLowerCase();
      if (!canDeleteSubscription(effectiveRole)) {
        return { success: false, error: 'Unauthorized: Only gym owners can delete subscriptions' };
      }

      withTransaction(db, () => {
        const sub = repos.subscriptions.getById(subId);
        if (!sub) throw new Error('Subscription not found');
        const targetClientId = clientId || client_id || sub.client_id;

        try {
          repos.subscriptions.deleteTransactionsBySub(subId);
        } catch (e) {
          try {
            repos.subscriptions.deleteTransactionsByClientAndCreatedAt(targetClientId, sub.created_at);
          } catch (e2) {}
        }

        try {
          const payments = repos.subscriptions.findPaymentsBySub(subId);
          for (const p of payments) {
            try {
              const tx = repos.subscriptions.findLatestTransactionByClientAndAmount(targetClientId, p.amount);
              if (tx) {
                repos.subscriptions.deleteTransactionById(tx.id);
              }
            } catch (e) {}
          }
        } catch (e) {}

        repos.subscriptions.deletePaymentsBySub(subId);
        repos.subscriptions.deleteSubscription(subId);

        const newDebt = repos.subscriptions.getRemainingDebt(targetClientId);
        const frozenSub = repos.subscriptions.getFrozenByClient(targetClientId);
        const today = getTodayStr();

        if (frozenSub) {
          repos.subscriptions.updateClientOnSubscription(targetClientId, {
            startDate: frozenSub.start_date,
            endDate: frozenSub.end_date,
            status: 'frozen',
            isFrozen: 1,
            remainingDebt: newDebt
          });
        } else {
          const activeSub = repos.subscriptions.getActiveByClient(targetClientId);
          if (activeSub) {
            repos.subscriptions.updateClientOnSubscription(targetClientId, {
              startDate: activeSub.start_date,
              endDate: activeSub.end_date,
              status: 'active',
              isFrozen: 0,
              remainingDebt: newDebt
            });
          } else {
            const previousSub = repos.subscriptions.getLatestByClient(targetClientId);
            if (previousSub) {
              const prevStatus = (previousSub.end_date && previousSub.end_date < today) ? 'expired' : 'active';
              repos.subscriptions.updateClientOnSubscription(targetClientId, {
                startDate: previousSub.start_date,
                endDate: previousSub.end_date,
                status: prevStatus,
                isFrozen: 0,
                remainingDebt: newDebt
              });
            } else {
              repos.subscriptions.updateClientOnSubscription(targetClientId, {
                startDate: null,
                endDate: null,
                status: 'active',
                isFrozen: 0,
                remainingDebt: newDebt
              });
            }
          }
        }

        return true;
      });

      runSync();
      return { success: true };
    } catch (err) {
      console.error('[subscriptions:delete] Error voiding subscription:', err.message);
      return { success: false, error: err.message };
    }
  }

  return {
    create,
    renew,
    freeze,
    unfreeze,
    checkIn,
    createCheckin,
    getHistory,
    update,
    deleteSubscription,
    delete: deleteSubscription
  };
}

module.exports = { createSubscriptionsService };
