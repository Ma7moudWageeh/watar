import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, act } from '@testing-library/react';
import * as BaseAuth from '../../../.baseline/src/context/AuthContext.jsx';
import BaseReports from '../../../.baseline/src/pages/Reports.jsx';
import * as CurAuth from '../../context/AuthContext.jsx';
import CurReports from '../../pages/Reports.jsx';
import { compareTrees, makeApi, flush } from '../helpers/diffKit.jsx';
import { fixtures } from '../helpers/fixtures.js';

const baselineReports = { Page: BaseReports, AuthProvider: BaseAuth.AuthProvider };
const currentReports = { Page: CurReports, AuthProvider: CurAuth.AuthProvider };

const treeOpts = (role = 'owner', scenario = null) => () => ({
  route: '/reports',
  path: '/reports',
  session: fixtures.sessionFor(role),
  api: makeApi(fixtures.apiResults),
  scenario,
});

describe('Reports Differential & Behavior Tests', () => {
  describe.each(['owner', 'reception'])('Initial Render - Role: %s', (role) => {
    it('renders identically on baseline vs current and makes identical API calls', async () => {
      const { a, b } = await compareTrees(baselineReports, currentReports, treeOpts(role));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Reception Shield Invariants', () => {
    it('strictly shows Access Restricted screen and blocks access for reception', async () => {
      const scenario = async (utils, snap) => {
        const restrictedHeader = utils.container.querySelector('h2');
        expect(restrictedHeader?.textContent).toContain('Access Restricted');
        expect(utils.container.textContent).toContain('Financial reports and analytics are strictly restricted');

        // Confirm no financial or card totals leak to reception
        expect(utils.container.textContent).not.toContain('Total Revenue');
        expect(utils.container.textContent).not.toContain('Payments Ledger');
        expect(utils.container.textContent).not.toContain('Expenses Log');

        snap('reception-restricted-verified');
      };

      const { a, b } = await compareTrees(baselineReports, currentReports, treeOpts('reception', scenario));
      expect(b.snaps).toEqual(a.snaps);
    });
  });

  describe('Timeframe Switching (Owner)', () => {
    it('clicks through today, week, month, and historical tabs identically', async () => {
      const scenario = async (utils, snap) => {
        snap('01-initial-month');

        // Click Today
        const todayBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.trim() === 'Today'
        );
        expect(todayBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(todayBtn);
        });
        await flush();
        snap('02-today-timeframe');

        // Click This Week
        const weekBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.trim() === 'This Week'
        );
        expect(weekBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(weekBtn);
        });
        await flush();
        snap('03-week-timeframe');

        // Click All-Time Monthly Archive
        const archiveBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('All-Time Monthly Archive')
        );
        expect(archiveBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(archiveBtn);
        });
        await flush();
        snap('04-historical-archive');

        // Click back to This Month
        const monthBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.trim() === 'This Month'
        );
        expect(monthBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(monthBtn);
        });
        await flush();
        snap('05-back-to-month');
      };

      const { a, b } = await compareTrees(baselineReports, currentReports, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Ledger Tab Navigation (Owner)', () => {
    it('switches between Payments Ledger and Expenses Log identically', async () => {
      const scenario = async (utils, snap) => {
        snap('payments-ledger-active');

        // Click Expenses Log tab
        const expensesTabBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Expenses Log')
        );
        expect(expensesTabBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(expensesTabBtn);
        });
        await flush();
        snap('expenses-log-active');

        // Click back to Payments Ledger tab
        const paymentsTabBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Payments Ledger')
        );
        expect(paymentsTabBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(paymentsTabBtn);
        });
        await flush();
        snap('payments-ledger-reopened');
      };

      const { a, b } = await compareTrees(baselineReports, currentReports, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Expense Operations (Owner)', () => {
    it('opens log expense modal, fills form, and submits expense creation identically', async () => {
      const scenario = async (utils, snap) => {
        const logExpenseBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Log Expense')
        );
        expect(logExpenseBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(logExpenseBtn);
        });
        await flush();
        snap('expense-modal-open');

        // Fill form fields
        const titleInput = utils.container.querySelector('input[placeholder*="July Electricity"]');
        const amountInput = utils.container.querySelector('input[placeholder="150.00"]');
        const categorySelect = utils.container.querySelector('select');
        const notesTextarea = utils.container.querySelector('textarea');

        expect(titleInput).toBeTruthy();
        expect(amountInput).toBeTruthy();
        expect(categorySelect).toBeTruthy();

        await act(async () => {
          fireEvent.change(titleInput, { target: { value: 'Water Utility Bill' } });
          fireEvent.change(amountInput, { target: { value: '450.00' } });
          fireEvent.change(categorySelect, { target: { value: 'Utilities' } });
          if (notesTextarea) {
            fireEvent.change(notesTextarea, { target: { value: 'Paid via bank transfer' } });
          }
        });
        snap('expense-form-filled');

        // Submit form
        const submitBtn = Array.from(utils.container.querySelectorAll('button[type="submit"]')).find((b) =>
          b.textContent.includes('Save Expense')
        );
        expect(submitBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(submitBtn);
        });
        await flush();
        snap('expense-saved');
      };

      const { a, b } = await compareTrees(baselineReports, currentReports, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });

    it('prompts confirmation and deletes expense identically', async () => {
      window.confirm = vi.fn(() => true);

      const scenario = async (utils, snap) => {
        // Switch to Expenses tab
        const expensesTabBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Expenses Log')
        );
        await act(async () => {
          fireEvent.click(expensesTabBtn);
        });
        await flush();

        // Click delete on first expense
        const deleteBtns = Array.from(utils.container.querySelectorAll('button')).filter((b) =>
          b.querySelector('svg.lucide-trash2') || b.querySelector('svg.lucide-trash-2')
        );
        expect(deleteBtns.length).toBeGreaterThan(0);
        await act(async () => {
          fireEvent.click(deleteBtns[0]);
        });
        await flush();
        snap('expense-deleted');
      };

      const { a, b } = await compareTrees(baselineReports, currentReports, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Receipt Printing (Owner)', () => {
    it('triggers thermal receipt print from payments ledger identically', async () => {
      const scenario = async (utils, snap) => {
        const printReceiptBtns = Array.from(utils.container.querySelectorAll('button')).filter((b) =>
          b.title === 'Print Thermal Receipt'
        );
        expect(printReceiptBtns.length).toBeGreaterThan(0);
        await act(async () => {
          fireEvent.click(printReceiptBtns[0]);
        });
        await flush();
        snap('receipt-printed');
      };

      const { a, b } = await compareTrees(baselineReports, currentReports, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });
});
