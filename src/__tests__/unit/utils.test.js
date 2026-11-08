import { describe, it, expect } from 'vitest';
import { formatCurrency, formatEgp } from '../../utils/currency.js';
import { getStatusBadge } from '../../utils/statusBadges.jsx';
import { isClientBirthdayToday, matchesClientSearch, filterAndSortClients } from '../../utils/clientFilter.js';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../../utils/dateFormat.js';

describe('Frontend Pure Utilities', () => {
  describe('currency formatting', () => {
    it('formats amount with EGP suffix and commas', () => {
      expect(formatCurrency(1500)).toBe('1,500 EGP');
      expect(formatCurrency(0)).toBe('0 EGP');
      expect(formatCurrency(null)).toBe('0 EGP');
      expect(formatEgp(250000)).toBe('250,000 EGP');
    });
  });

  describe('dateFormat', () => {
    it('formats ISO dates as DD/MM/YYYY', () => {
      expect(formatDateDDMMYYYY('2026-11-08')).toBe('08/11/2026');
      expect(formatDateDDMMYYYY('2026-05-04T12:00:00')).toBe('04/05/2026');
    });
  });

  describe('clientFilter', () => {
    const clients = [
      { id: 1, name: 'Ahmed Ali', phone: '01000000001', client_code: 'AG-0001', status: 'ACTIVE', remaining_debt: 0, date_of_birth: '1995-11-08' },
      { id: 2, name: 'Sara Hassan', phone: '01000000002', client_code: 'AG-0002', status: 'EXPIRED', remaining_debt: 200, date_of_birth: '1998-01-15' },
      { id: 3, name: 'Mohamed Tarek', phone: '01000000003', client_code: 'AG-0003', status: 'FROZEN', remaining_debt: 50, date_of_birth: '1992-03-20' },
    ];

    it('matches search query across name, phone, code, and id', () => {
      expect(matchesClientSearch(clients[0], 'ahmed')).toBe(true);
      expect(matchesClientSearch(clients[0], '01000000001')).toBe(true);
      expect(matchesClientSearch(clients[0], 'AG-0001')).toBe(true);
      expect(matchesClientSearch(clients[0], '999')).toBe(false);
    });

    it('filters by status tabs', () => {
      const active = filterAndSortClients(clients, { activeTab: 'ACTIVE' });
      expect(active).toHaveLength(1);
      expect(active[0].name).toBe('Ahmed Ali');

      const debt = filterAndSortClients(clients, { activeTab: 'DEBT' });
      expect(debt).toHaveLength(2);
      expect(debt[0].remaining_debt).toBe(200); // Sorted descending
      expect(debt[1].remaining_debt).toBe(50);
    });

    it('identifies today birthdays', () => {
      const today = new Date('2026-11-08T12:00:00');
      expect(isClientBirthdayToday(clients[0], today)).toBe(true);
      expect(isClientBirthdayToday(clients[1], today)).toBe(false);
    });
  });
});
