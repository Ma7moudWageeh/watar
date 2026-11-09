/**
 * Pure calculation and filtering helpers for the Clients feature.
 */
import { getClientEffectiveStatus, isClientBirthdayToday, addDays } from '../../../utils/dateFormat';
import { matchesClientSearch } from '../../../utils/clientFilter';

export { matchesClientSearch, isClientBirthdayToday };

export function calcAge(birthDate) {
  if (!birthDate) return '';
  const today = new Date();
  const dob = new Date(birthDate);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age > 0 ? String(age) : '';
}

export function getInitials(name) {
  if (!name) return '??';
  const parts = name.trim().split(' ');
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.substring(0, 2).toUpperCase();
}

export function calculateDebtCount(clients = []) {
  return clients.filter((c) => Number(c.remaining_debt || 0) > 0).length;
}

export function calculateTotalDebt(clients = [], canViewFinancials = false) {
  if (!canViewFinancials) return 0;
  return clients.reduce((sum, c) => sum + Number(c.remaining_debt || 0), 0);
}

export function calculateBirthdaysCount(clients = []) {
  return clients.filter((c) => isClientBirthdayToday(c)).length;
}

export function calculateKpiCounts({ clients = [], statusCounts = {}, totalClients = 0 }) {
  const totalCount = clients.length > 0 ? clients.length : (statusCounts.all || totalClients || 0);
  const activeCount = clients.length > 0 ? clients.filter((c) => getClientEffectiveStatus(c) === 'ACTIVE').length : (statusCounts.active || 0);
  const frozenCount = clients.length > 0 ? clients.filter((c) => getClientEffectiveStatus(c) === 'FROZEN').length : (statusCounts.frozen || 0);
  const expiredCount = clients.length > 0 ? clients.filter((c) => getClientEffectiveStatus(c) === 'EXPIRED').length : (statusCounts.expired || 0);
  return { totalCount, activeCount, frozenCount, expiredCount };
}

export function filterAndSortClientsList(clients = [], { searchQuery = '', activeTab = 'ALL' } = {}) {
  const normTab = String(activeTab || 'ALL').toUpperCase();
  const q = String(searchQuery || '').trim().toLowerCase();

  const filtered = clients.filter((client) => {
    if (q) {
      const matchesName = (client.name || '').toLowerCase().includes(q);
      const matchesPhone = (client.phone || '').includes(q);
      const matchesCode = (client.client_code || '').toLowerCase().includes(q);
      const matchesId = String(client.id || '').includes(q);
      if (!matchesName && !matchesPhone && !matchesCode && !matchesId) return false;
    }

    if (normTab === 'ACTIVE') {
      return getClientEffectiveStatus(client) === 'ACTIVE';
    }
    if (normTab === 'FROZEN') {
      return getClientEffectiveStatus(client) === 'FROZEN';
    }
    if (normTab === 'EXPIRED') {
      return getClientEffectiveStatus(client) === 'EXPIRED';
    }
    if (normTab === 'DEBT') {
      return Number(client.remaining_debt || 0) > 0;
    }
    if (normTab === 'BIRTHDAYS') {
      return isClientBirthdayToday(client);
    }
    return true; // 'ALL' tab
  });

  if (normTab === 'DEBT') {
    return filtered.sort((a, b) => {
      const debtDiff = Number(b.remaining_debt || 0) - Number(a.remaining_debt || 0);
      if (debtDiff !== 0) return debtDiff;
      return (b.id || 0) - (a.id || 0);
    });
  }
  if (normTab === 'BIRTHDAYS') {
    return filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }
  if (normTab === 'EXPIRED') {
    return filtered.sort((a, b) => {
      const dateA = new Date(a.end_date || a.subscription_end || a.latest_end_date || 0).getTime();
      const dateB = new Date(b.end_date || b.subscription_end || b.latest_end_date || 0).getTime();
      if (dateB !== dateA) return dateB - dateA;
      return (b.id || 0) - (a.id || 0);
    });
  }
  return filtered.sort((a, b) => (b.id || 0) - (a.id || 0));
}

export function computeEndDatePreview({ addInitialMembership, packageId, packages = [], startDate }) {
  if (!addInitialMembership || !packageId || !startDate) return null;
  const pkg = packages.find((p) => p.id.toString() === String(packageId));
  if (!pkg) return null;
  const duration = pkg.duration_days || 30;
  return addDays(startDate, duration - 1);
}
