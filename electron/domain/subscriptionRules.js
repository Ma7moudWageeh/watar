'use strict';

/**
 * Pure domain rules for subscription dates, periods, and stacking.
 * These functions NEVER read the system clock directly.
 */

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().split('T')[0];
}

function daysBetween(fromDateStr, toDateStr) {
  const from = new Date(fromDateStr + 'T00:00:00');
  const to = new Date(toDateStr + 'T00:00:00');
  const diff = Math.floor((to - from) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
}

function calculateSubscriptionPeriod({ startDate, durationDays = 30 }) {
  const duration = Number(durationDays) || 30;
  const start = startDate;
  const end = addDays(start, duration - 1);
  return {
    startDate: start,
    endDate: end,
    durationDays: duration
  };
}

function calculateRenewalPeriod({ latestSubEndDate, requestedStartDate, durationDays = 30, today, shouldStack = true }) {
  const duration = Number(durationDays) || 30;
  const hasActivePlan = Boolean(latestSubEndDate && latestSubEndDate >= today);
  const stack = Boolean(shouldStack);

  let startDateStr;
  let endDateStr;

  if (hasActivePlan && stack && !requestedStartDate) {
    startDateStr = addDays(latestSubEndDate, 1);
    endDateStr = addDays(startDateStr, duration - 1);
  } else {
    const baseDateStr = requestedStartDate || today;
    startDateStr = baseDateStr;
    endDateStr = addDays(baseDateStr, duration - 1);
  }

  return {
    startDate: startDateStr,
    endDate: endDateStr,
    durationDays: duration
  };
}

function calculateUpdatedPeriod({ startDate, endDate, fallbackDurationDays = 30 }) {
  let durationDays = Number(fallbackDurationDays) || 30;
  if (startDate && endDate) {
    try {
      durationDays = Math.max(1, daysBetween(startDate, endDate) + 1);
    } catch (e) {
      durationDays = Number(fallbackDurationDays) || 30;
    }
  }
  return {
    startDate,
    endDate,
    durationDays
  };
}

function validateFreezeEligibility(status) {
  if (status !== 'active') {
    return {
      allowed: false,
      error: `Cannot freeze subscription with status '${status}'`
    };
  }
  return { allowed: true };
}

function calculateFreeze({ mode = 'indefinite', freezeDays, freezeDate, currentEndDate }) {
  const freezeMode = mode === 'timed' ? 'timed' : 'indefinite';

  if (freezeMode === 'timed') {
    const days = parseInt(freezeDays, 10);
    if (!days || days < 1) {
      throw new Error('Freeze days must be a positive number for timed freeze.');
    }

    const freezeEndDate = addDays(freezeDate, days);
    return {
      freezeMode: 'timed',
      freezeDate,
      freezeEndDate,
      endDate: currentEndDate,
      isFrozen: 1,
      status: 'frozen'
    };
  }

  return {
    freezeMode: 'indefinite',
    freezeDate,
    freezeEndDate: null,
    endDate: currentEndDate,
    isFrozen: 1,
    status: 'frozen'
  };
}

function validateUnfreezeEligibility(status) {
  if (status !== 'frozen') {
    return {
      allowed: false,
      error: 'Subscription is not frozen'
    };
  }
  return { allowed: true };
}

function calculateUnfreeze({ sub, today }) {
  const frozenOn = String(sub?.frozen_on || sub?.freeze_date || today).slice(0, 10);
  let daysElapsed = daysBetween(frozenOn, today);

  if (sub?.freeze_mode === 'timed' && sub?.freeze_end_date) {
    const requestedDays = daysBetween(frozenOn, String(sub.freeze_end_date).slice(0, 10));
    daysElapsed = Math.min(daysElapsed, requestedDays);
  }

  const newEndDate = addDays(sub.end_date, daysElapsed);
  const totalFrozenDays = (Number(sub?.frozen_days) || 0) + daysElapsed;

  return {
    endDate: newEndDate,
    end_date: newEndDate,
    daysElapsed,
    added_days: daysElapsed,
    totalFrozenDays,
    status: 'active',
    isFrozen: 0
  };
}

function determineInitialStatus(endDate, today) {
  if (!endDate) return 'active';
  return endDate < today ? 'expired' : 'active';
}

function determineUpdatedStatus({ currentStatus, newEndDate, today }) {
  if (currentStatus === 'frozen') return 'frozen';
  if (newEndDate && newEndDate < today) return 'expired';
  return 'active';
}

function determineSubscriptionStatus({ status, isFrozen, endDate, today }) {
  if (isFrozen === 1 || isFrozen === true || status === 'frozen') {
    return 'frozen';
  }
  if (endDate && endDate < today) {
    return 'expired';
  }
  return status || 'active';
}

function determineRollbackStatus(sub, today) {
  if (!sub) return 'active';
  if (sub.status === 'frozen' || sub.is_frozen === 1) return 'frozen';
  if (sub.end_date && sub.end_date < today) return 'expired';
  return 'active';
}

function isSubscriptionActive(sub, today) {
  if (!sub) return false;
  if (sub.status !== 'active') return false;
  if (sub.is_frozen === 1 || sub.is_frozen === true) return false;
  if (sub.end_date && sub.end_date < today) return false;
  return true;
}

function isSubscriptionFrozen(sub) {
  if (!sub) return false;
  return Boolean(sub.status === 'frozen' || sub.is_frozen === 1 || sub.is_frozen === true);
}

function isSubscriptionExpired(sub, today) {
  if (!sub) return false;
  if (sub.status === 'expired') return true;
  if (sub.status !== 'frozen' && sub.end_date && sub.end_date < today) return true;
  return false;
}

module.exports = {
  addDays,
  daysBetween,
  calculateSubscriptionPeriod,
  calculateRenewalPeriod,
  calculateUpdatedPeriod,
  validateFreezeEligibility,
  calculateFreeze,
  validateUnfreezeEligibility,
  calculateUnfreeze,
  determineInitialStatus,
  determineUpdatedStatus,
  determineSubscriptionStatus,
  determineRollbackStatus,
  isSubscriptionActive,
  isSubscriptionFrozen,
  isSubscriptionExpired
};
