/**
 * Pure utilities for client search matching, tab filtering, and sorting.
 */

export function isClientBirthdayToday(client, refDate = new Date()) {
  if (!client || !client.date_of_birth) return false;
  const dobParts = String(client.date_of_birth).split('T')[0].split('-');
  if (dobParts.length < 3) return false;
  const month = parseInt(dobParts[1], 10);
  const day = parseInt(dobParts[2], 10);
  return (refDate.getMonth() + 1) === month && refDate.getDate() === day;
}

export function matchesClientSearch(client, query) {
  if (!query) return true;
  const q = String(query).trim().toLowerCase();
  if (!q) return true;
  const matchesName = (client.name || '').toLowerCase().includes(q);
  const matchesPhone = (client.phone || '').includes(q);
  const matchesCode = (client.client_code || '').toLowerCase().includes(q);
  const matchesId = String(client.id || '').includes(q);
  return matchesName || matchesPhone || matchesCode || matchesId;
}

export function filterAndSortClients(clients = [], {
  searchQuery = '',
  activeTab = 'ALL',
  getStatus = (c) => c.status || 'NO PLAN',
  refDate = new Date()
} = {}) {
  const normTab = String(activeTab || 'ALL').toUpperCase();
  const q = String(searchQuery || '').trim().toLowerCase();

  const filtered = clients.filter((client) => {
    if (!matchesClientSearch(client, q)) return false;

    if (normTab === 'ACTIVE') {
      return getStatus(client) === 'ACTIVE';
    }
    if (normTab === 'FROZEN') {
      return getStatus(client) === 'FROZEN';
    }
    if (normTab === 'EXPIRED') {
      return getStatus(client) === 'EXPIRED';
    }
    if (normTab === 'DEBT') {
      return Number(client.remaining_debt || 0) > 0;
    }
    if (normTab === 'BIRTHDAYS') {
      return isClientBirthdayToday(client, refDate);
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
