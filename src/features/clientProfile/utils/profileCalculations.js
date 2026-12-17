import { getTodayStr, addDays } from '../../../utils/dateFormat';

export function calcAge(birthDate) {
  if (!birthDate) return null;
  const today = new Date();
  const dob = new Date(birthDate);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age > 0 ? age : null;
}

export function fmt(val, fallback = '—') {
  return val !== null && val !== undefined && val !== '' ? val : fallback;
}

export function getInitials(name) {
  if (!name) return '??';
  const parts = name.trim().split(/\s+/);
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.substring(0, Math.min(name.length, 3)).toUpperCase();
}

export function computePricingBreakdown(price, paidAmount) {
  const cleanPrice = Number(parseFloat(price || 0).toFixed(2));
  const cleanPaid = Number(parseFloat(paidAmount || 0).toFixed(2));
  const planPrice = Math.max(0, cleanPrice);
  const paid = Math.max(0, cleanPaid);
  const remainingAmount = Math.max(0, Number((planPrice - paid).toFixed(2)));
  return { planPrice, paidAmount: paid, remainingAmount };
}

export function computeRenewalDates({
  hasActivePlan,
  stackAfterCurrent,
  currentEndDate,
  formStartDate,
  durationDays = 30,
}) {
  const todayStr = getTodayStr();
  let computedStartDate;
  if (hasActivePlan && stackAfterCurrent) {
    computedStartDate = addDays(currentEndDate, 1);
  } else {
    computedStartDate = formStartDate || todayStr;
  }
  const computedEndDate = computedStartDate ? addDays(computedStartDate, durationDays - 1) : null;
  return { computedStartDate, computedEndDate };
}

export function calculateWeightDiff(currentWeight, prevWeight) {
  if (prevWeight === null || prevWeight === undefined) return null;
  return (currentWeight - prevWeight).toFixed(1);
}

export const STATUS_BADGE_MAP = {
  ACTIVE: 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30',
  EXPIRED: 'bg-[#F43F5E]/15 text-[#F43F5E] border-[#F43F5E]/30',
  FROZEN: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/30',
  INACTIVE: 'bg-[#202222] text-[#868989] border-[#2A2C2C]',
  'NO PLAN': 'bg-[#202222] text-[#868989] border-[#2A2C2C]',
};

export const STATUS_LABEL_MAP = {
  ACTIVE: 'Active',
  EXPIRED: 'Expired',
  FROZEN: 'FROZEN',
  INACTIVE: 'Inactive',
  'NO PLAN': 'No Plan',
};
