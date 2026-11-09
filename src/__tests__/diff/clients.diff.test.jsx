import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, act } from '@testing-library/react';
import * as BaseAuth from '../../../.baseline/src/context/AuthContext.jsx';
import BaseClients from '../../../.baseline/src/pages/Clients.jsx';
import * as CurAuth from '../../context/AuthContext.jsx';
import CurClients from '../../pages/Clients.jsx';
import { compareTrees, runTree, makeApi, flush, wait } from '../helpers/diffKit.jsx';
import { fixtures } from '../helpers/fixtures.js';

const baselineClients = { Page: BaseClients, AuthProvider: BaseAuth.AuthProvider };
const currentClients = { Page: CurClients, AuthProvider: CurAuth.AuthProvider };

describe('Clients Differential & Behavior Tests', () => {
  describe.each(['owner', 'reception'])('Role: %s', (role) => {
    it('renders identically on baseline vs current and makes identical API calls', async () => {
      const { a, b } = await compareTrees(baselineClients, currentClients, () => ({
        route: '/clients',
        session: fixtures.sessionFor(role),
        api: makeApi(fixtures.apiResults),
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Tab Navigation and Filtering', () => {
    it('clicking every tab updates DOM and state identically between baseline and current', async () => {
      const scenario = async (utils, snap) => {
        const tabs = ['ALL', 'FROZEN', 'EXPIRED', 'DEBT', 'BIRTHDAYS'];
        for (const tab of tabs) {
          const tabCard = Array.from(utils.container.querySelectorAll('.card')).find(
            (el) => el.textContent.toUpperCase().includes(tab)
          );
          expect(tabCard).toBeTruthy();
          await act(async () => {
            fireEvent.click(tabCard);
          });
          await flush();
          snap(`tab-${tab}`);
        }
      };

      const { a, b } = await compareTrees(baselineClients, currentClients, () => ({
        route: '/clients',
        session: fixtures.sessionFor('owner'),
        api: makeApi(fixtures.apiResults),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
    });
  });

  describe('Debounced Search Typing', () => {
    it('typing into search input debounces and calls clients.getAll identically', async () => {
      const scenario = async (utils, snap) => {
        const searchInput = utils.container.querySelector('input[placeholder="Search clients..."]');
        expect(searchInput).toBeTruthy();

        await act(async () => {
          fireEvent.change(searchInput, { target: { value: 'Ahmed' } });
        });
        snap('typing-ahmed');

        await wait(500);
        await flush();
        snap('after-debounce');
      };

      const { a, b } = await compareTrees(baselineClients, currentClients, () => ({
        route: '/clients',
        session: fixtures.sessionFor('owner'),
        api: makeApi(fixtures.apiResults),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Reception Shield Invariants', () => {
    it('reception with cached active tab in sessionStorage resets to all, masks EGP debt total, and omits delete button', async () => {
      const cachedSession = {
        ...fixtures.sessionFor('reception'),
        alpha_clients_view_state: JSON.stringify({
          activeTab: 'active',
          searchQuery: '',
          scrollOffset: 0,
          shouldRestoreScroll: false,
        }),
      };

      const { a, b } = await compareTrees(baselineClients, currentClients, () => ({
        route: '/clients',
        session: cachedSession,
        api: makeApi(fixtures.apiResults),
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
      expect(b.storage).toEqual(a.storage);

      const html = b.snaps[0].html;
      // 1. Reception must not see ACTIVE card
      expect(html).not.toContain('lg:grid-cols-6');
      expect(html).toContain('lg:grid-cols-5');

      // 2. Filter must be reset to ALL
      expect(html).toContain('Filter: <span class="text-slate-300 font-semibold">ALL</span>');

      // 3. DEBT card text for reception must NOT show EGP Total
      expect(html).not.toContain('EGP Total');

      // 4. Delete control is absent for reception
      const deleteButtons = utilsFindDeleteButtons(html);
      expect(deleteButtons).toBe(0);
    });

    it('owner displays ACTIVE card, displays total EGP debt, and shows delete button', async () => {
      const res = await runTree(currentClients, {
        route: '/clients',
        session: fixtures.sessionFor('owner'),
        api: makeApi(fixtures.apiResults),
      });

      const html = res.snaps[0].html;
      expect(html).toContain('lg:grid-cols-6');
      expect(html).toContain('Active');
      expect(html).toContain('EGP Total');
      const deleteButtons = utilsFindDeleteButtons(html);
      expect(deleteButtons).toBeGreaterThan(0);
    });
  });

  describe('Add Client with Initial Membership & Print Flow', () => {
    it('opens add client modal, fills form, toggles membership, and submits with print identically', async () => {
      const scenario = async (utils, snap) => {
        // Wait for initial mount debounce timer to settle deterministically
        await wait(350);
        await flush();

        // Open Add Client modal
        const addBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Add Client')
        );
        expect(addBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(addBtn);
        });
        await flush();
        snap('add-modal-open');

        // Fill Name and Phone
        const nameInput = utils.container.querySelector('input[placeholder="e.g. Ahmed Mohamed"]');
        const phoneInput = utils.container.querySelector('input[placeholder="e.g. 01012345678"]');
        expect(nameInput).toBeTruthy();
        expect(phoneInput).toBeTruthy();

        await act(async () => {
          fireEvent.change(nameInput, { target: { value: 'Karim Mostafa' } });
          fireEvent.change(phoneInput, { target: { value: '01099998888' } });
        });

        // Toggle Initial Subscription
        const toggleBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.className.includes('rounded-full') && b.className.includes('transition-colors')
        );
        expect(toggleBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(toggleBtn);
        });
        await flush();
        snap('membership-toggled');

        // Submit via "Save & Print Receipt"
        const printBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Save & Print Receipt')
        );
        expect(printBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(printBtn);
        });
        await wait(350);
        await flush();
        snap('add-submitted');
      };

      const { a, b } = await compareTrees(baselineClients, currentClients, () => ({
        route: '/clients',
        session: fixtures.sessionFor('owner'),
        api: makeApi(fixtures.apiResults),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);

      const createdClient = b.calls.find((c) => c.key === 'clients.create');
      const createdSub = b.calls.find((c) => c.key === 'subscriptions.create');
      const printedReceipt = b.calls.find((c) => c.key === 'print.receipt');
      expect(createdClient).toBeTruthy();
      expect(createdSub).toBeTruthy();
      expect(printedReceipt).toBeTruthy();
    });
  });

  describe('Edit Client Flow', () => {
    it('opens edit modal for a client, updates details, and submits identically', async () => {
      const scenario = async (utils, snap) => {
        await wait(350);
        await flush();

        const editBtn = utils.container.querySelector('button[title="Edit"]');
        expect(editBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(editBtn);
        });
        await flush();
        snap('edit-modal-open');

        const nameInput = utils.container.querySelector('input[placeholder="e.g. Ahmed Mohamed"]');
        expect(nameInput).toBeTruthy();
        await act(async () => {
          fireEvent.change(nameInput, { target: { value: 'Ahmed Ali Updated' } });
        });

        const saveBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Save Changes')
        );
        expect(saveBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(saveBtn);
        });
        await wait(350);
        await flush();
        snap('edit-submitted');
      };

      const { a, b } = await compareTrees(baselineClients, currentClients, () => ({
        route: '/clients',
        session: fixtures.sessionFor('owner'),
        api: makeApi(fixtures.apiResults),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);

      const updateCall = b.calls.find((c) => c.key === 'clients.update');
      expect(updateCall).toBeTruthy();
    });
  });

  describe('Delete Client as Owner', () => {
    it('prompts confirmation and deletes client permanently', async () => {
      const originalConfirm = window.confirm;
      window.confirm = vi.fn(() => true);

      const scenario = async (utils, snap) => {
        await wait(350);
        await flush();

        const deleteBtn = utils.container.querySelector('button[title="Delete"]');
        expect(deleteBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(deleteBtn);
        });
        await wait(350);
        await flush();
        snap('deleted-client');
      };

      const { a, b } = await compareTrees(baselineClients, currentClients, () => ({
        route: '/clients',
        session: fixtures.sessionFor('owner'),
        api: makeApi(fixtures.apiResults),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);

      const deleteCall = b.calls.find((c) => c.key === 'clients.delete');
      expect(deleteCall).toBeTruthy();

      window.confirm = originalConfirm;
    });
  });
});

function utilsFindDeleteButtons(html) {
  const matches = html.match(/title="Delete"/g);
  return matches ? matches.length : 0;
}
