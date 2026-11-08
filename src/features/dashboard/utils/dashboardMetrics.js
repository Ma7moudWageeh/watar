import { addDays, calculateDaysRemaining, getClientEffectiveStatus, getTodayStr } from '../../../utils/dateFormat';

export function calculateDebtsSummary(clientsList, isOwner) {
  const allClients = Array.isArray(clientsList) ? clientsList : (clientsList?.clients || []);
  const withDebts = allClients.filter((c) => Number(c.remaining_debt || 0) > 0);
  const debtsCount = withDebts.length;
  const debtsTotal = isOwner ? withDebts.reduce((sum, c) => sum + Number(c.remaining_debt || 0), 0) : 0;
  return { debtsCount, debtsTotal };
}

export function timeLeftLabel(daysRemaining) {
  const days = Number(daysRemaining);
  if (days === 0) return 'TODAY';
  if (days === 1) return '1 DAY';
  return `${days} DAYS`;
}

export function filterValidExpiringClients(expiringList) {
  return (expiringList || []).filter((sub) => {
    const endDate = sub.end_date || sub.subscription_end || sub.latest_end_date;
    const daysRemaining = calculateDaysRemaining(endDate);
    if (daysRemaining === null || daysRemaining < 0) return false;
    const status = getClientEffectiveStatus(sub);
    return status === 'ACTIVE' && daysRemaining <= 1;
  });
}

export function getVisibleCardsCount({ isOwner, frozenMembers = 0, debtsCount = 0, birthdaysCount = 0 }) {
  return (isOwner ? 1 : 0)
    + (frozenMembers > 0 ? 1 : 0)
    + (debtsCount > 0 ? 1 : 0)
    + (birthdaysCount > 0 ? 1 : 0);
}

export function getGridColsClass(visibleCardsCount) {
  return visibleCardsCount <= 1
    ? 'grid-cols-1 max-w-md'
    : visibleCardsCount === 2
    ? 'grid-cols-1 sm:grid-cols-2'
    : visibleCardsCount === 3
    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
}

export function computeRenewalDates({ currentEndDate, planDuration = 30, stackAfterCurrent = true, startDate, todayStr = getTodayStr() }) {
  const hasActivePlan = Boolean(currentEndDate && currentEndDate >= todayStr);
  const computedStartDate = hasActivePlan && stackAfterCurrent ? addDays(currentEndDate, 1) : (startDate || todayStr);
  const computedEndDate = addDays(computedStartDate, planDuration - 1);
  return { hasActivePlan, computedStartDate, computedEndDate };
}

export function computeSubscriptionPricing({ price, paidAmount }) {
  const cleanPrice = Number(parseFloat(price || 0).toFixed(2));
  const cleanPaid = Number(parseFloat(paidAmount !== '' && paidAmount !== undefined ? paidAmount : cleanPrice).toFixed(2));
  const planPrice = Math.max(0, cleanPrice);
  const paid = Math.max(0, cleanPaid);
  const remaining = Math.max(0, Number((planPrice - paid).toFixed(2)));
  return { planPrice, paidAmount: paid, remainingAmount: remaining };
}
