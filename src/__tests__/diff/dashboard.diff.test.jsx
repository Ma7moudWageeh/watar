import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, act } from '@testing-library/react';
import * as BaseAuth from '../../../.baseline/src/context/AuthContext.jsx';
import BaseDashboard from '../../../.baseline/src/pages/Dashboard.jsx';
import * as CurAuth from '../../context/AuthContext.jsx';
import CurDashboard from '../../pages/Dashboard.jsx';
import { compareTrees, runTree, makeApi, flush, wait } from '../helpers/diffKit.jsx';
import { fixtures } from '../helpers/fixtures.js';

const baselineDashboard = { Page: BaseDashboard, AuthProvider: BaseAuth.AuthProvider };
const currentDashboard = { Page: CurDashboard, AuthProvider: CurAuth.AuthProvider };

describe('Dashboard Differential & Behavior Tests', () => {
  describe.each(['owner', 'reception'])('Role: %s', (role) => {
    it('renders identically on baseline vs current and makes identical API calls', async () => {
      const { a, b } = await compareTrees(baselineDashboard, currentDashboard, () => ({
        route: '/',
        session: fixtures.sessionFor(role),
        api: makeApi(fixtures.apiResults),
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Reception Shield Invariants', () => {
    it('reception must NOT call payments.getAll, hides EGP debt total, and expiring table has col-span-full', async () => {
      const res = await runTree(currentDashboard, {
        route: '/',
        session: fixtures.sessionFor('reception'),
        api: makeApi(fixtures.apiResults),
      });

      const calledPayments = res.calls.some((c) => c.key === 'payments.getAll');
      expect(calledPayments).toBe(false);

      const html = res.snaps[0].html;
      expect(html).not.toContain('Today\'s Revenue');
      expect(html).not.toContain('EGP Total');
      expect(html).toContain('Unpaid Balances');
      expect(html).toContain('col-span-full w-full');
      expect(html).not.toContain('lg:col-span-2');
    });

    it('owner calls payments.getAll, displays EGP debt total, and expiring table has lg:col-span-2', async () => {
      const res = await runTree(currentDashboard, {
        route: '/',
        session: fixtures.sessionFor('owner'),
        api: makeApi(fixtures.apiResults),
      });

      const calledPayments = res.calls.some((c) => c.key === 'payments.getAll');
      expect(calledPayments).toBe(true);

      const html = res.snaps[0].html;
      expect(html).toContain('Today\'s Revenue');
      expect(html).toContain('EGP Total');
      expect(html).toContain('lg:col-span-2');
    });
  });

  describe('Owner Subscription Renewal Flow', () => {
    it('clicks renew on expiring row, opens modal, and submits renewal identically', async () => {
      const scenario = async (utils, snap) => {
        const renewButtons = utils.container.querySelectorAll('button');
        const renewBtn = Array.from(renewButtons).find((b) => b.textContent.includes('Renew'));
        expect(renewBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(renewBtn);
        });
        await flush();
        snap('renew-modal-open');

        const saveButton = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.trim() === 'Save'
        );
        expect(saveButton).toBeTruthy();

        await act(async () => {
          fireEvent.click(saveButton);
        });
        await flush();
        snap('renew-submitted');
      };

      const { a, b } = await compareTrees(baselineDashboard, currentDashboard, () => ({
        route: '/',
        session: fixtures.sessionFor('owner'),
        api: makeApi(fixtures.apiResults),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);

      const renewCall = b.calls.find((c) => c.key === 'subscriptions.renew');
      expect(renewCall).toBeTruthy();
      expect(renewCall.args[0]).toMatchObject({
        client_id: 4,
        price: 350,
        paid_amount: 350,
      });
    });
  });

  describe('Scroll Restoration', () => {
    it('restores scroll offset from alpha_dashboard_view_state on mount', async () => {
      const originalScrollTo = window.scrollTo;
      const scrollToSpy = vi.fn();
      window.scrollTo = scrollToSpy;

      try {
        const viewState = { scrollY: 350, shouldRestoreScroll: true };

        await runTree(currentDashboard, {
          route: '/',
          session: {
            ...fixtures.sessionFor('owner'),
            alpha_dashboard_view_state: viewState,
          },
          api: makeApi(fixtures.apiResults),
          scenario: async () => {
            // Wait for scroll restoration timer (50ms) + rAF inside component lifecycle
            await wait(120);
          },
        });

        expect(scrollToSpy).toHaveBeenCalledWith(
          expect.objectContaining({ top: 350, behavior: 'instant' })
        );
      } finally {
        window.scrollTo = originalScrollTo;
      }
    });
  });
});
