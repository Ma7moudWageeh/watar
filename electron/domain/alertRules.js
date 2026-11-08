'use strict';

const ALERT_TYPES = Object.freeze({
  EXPIRING_SOON: 'EXPIRING_SOON',
  EXPIRED_TODAY: 'EXPIRED_TODAY',
  BIRTHDAY: 'BIRTHDAY'
});

const ALERT_PRIORITY = Object.freeze({
  EXPIRED_TODAY: 1,
  EXPIRING_SOON: 2,
  BIRTHDAY: 3
});

function getAlertPriority(type) {
  return ALERT_PRIORITY[type] || 99;
}

function getIsoDate(referenceDate) {
  const d = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  return d.toISOString().split('T')[0];
}

function getBirthdayPatterns(referenceDate) {
  const d = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const mmdd = `${month}-${day}`;
  const ddmm = `${day}/${month}`;
  return {
    month,
    day,
    mmdd,
    ddmm,
    likeMmdd: `%-${mmdd}%`,
    likeDdmm: `${ddmm}%`
  };
}

function isBirthdayMatch(dateOfBirth, referenceDate) {
  if (!dateOfBirth || typeof dateOfBirth !== 'string') return false;
  const { mmdd, ddmm } = getBirthdayPatterns(referenceDate);
  const trimmed = dateOfBirth.trim();
  if (trimmed.endsWith(`-${mmdd}`) || trimmed.includes(`-${mmdd}-`) || trimmed === mmdd) {
    return true;
  }
  if (trimmed.startsWith(ddmm)) {
    return true;
  }
  return false;
}

function getExpiringSoonWindow(referenceDate) {
  const d = referenceDate instanceof Date ? new Date(referenceDate.getTime()) : new Date(referenceDate);
  const today = d.toISOString().split('T')[0];
  const nextDate = new Date(d.getTime());
  nextDate.setDate(nextDate.getDate() + 1);
  const tomorrow = nextDate.toISOString().split('T')[0];
  return { today, tomorrow };
}

function getExpiredWindow(referenceDate, days = 30) {
  const d = referenceDate instanceof Date ? new Date(referenceDate.getTime()) : new Date(referenceDate);
  const today = d.toISOString().split('T')[0];
  const pastDate = new Date(d.getTime());
  pastDate.setDate(pastDate.getDate() - days);
  const pastDateStr = pastDate.toISOString().split('T')[0];
  return { today, pastDate: pastDateStr };
}

function calculateDaysUntilExpiry(endDateStr, referenceDate) {
  const end = new Date(endDateStr);
  end.setHours(0, 0, 0, 0);
  const ref = new Date(referenceDate);
  ref.setHours(0, 0, 0, 0);
  const diffTime = end.getTime() - ref.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

function calculateDaysExpired(endDateStr, referenceDate) {
  return -calculateDaysUntilExpiry(endDateStr, referenceDate);
}

function isExpiringSoon(endDateStr, referenceDate) {
  const daysLeft = calculateDaysUntilExpiry(endDateStr, referenceDate);
  return daysLeft >= 0 && daysLeft <= 1;
}

module.exports = {
  ALERT_TYPES,
  ALERT_PRIORITY,
  getAlertPriority,
  getIsoDate,
  getBirthdayPatterns,
  isBirthdayMatch,
  getExpiringSoonWindow,
  getExpiredWindow,
  calculateDaysUntilExpiry,
  calculateDaysExpired,
  isExpiringSoon
};
