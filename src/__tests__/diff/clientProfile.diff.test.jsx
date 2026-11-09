import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, act } from '@testing-library/react';
import * as BaseAuth from '../../../.baseline/src/context/AuthContext.jsx';
import BaseClientProfile from '../../../.baseline/src/pages/ClientProfile.jsx';
import * as CurAuth from '../../context/AuthContext.jsx';
import CurClientProfile from '../../pages/ClientProfile.jsx';
import { compareTrees, runTree, makeApi, flush, wait } from '../helpers/diffKit.jsx';
import { fixtures } from '../helpers/fixtures.js';

const baselineProfile = { Page: BaseClientProfile, AuthProvider: BaseAuth.AuthProvider };
const currentProfile = { Page: CurClientProfile, AuthProvider: CurAuth.AuthProvider };

const treeOpts = (role = 'owner', scenario = null, state = null) => () => ({
  route: '/clients/1',
  path: '/clients/:id',
  session: fixtures.sessionFor(role),
  api: makeApi(fixtures.apiResults),
  scenario,
});

describe('ClientProfile Differential & Behavior Tests', () => {
  describe.each(['owner', 'reception'])('Initial Render - Role: %s', (role) => {
    it('renders identically on baseline vs current and makes identical API calls', async () => {
      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts(role));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Reception Shield Invariants', () => {
    it('hides delete client button and delete subscription buttons for reception', async () => {
      const scenario = async (utils, snap) => {
        // Assert Delete Client button is absent
        const deleteClientBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Delete Client')
        );
        expect(deleteClientBtn).toBeUndefined();

        // Assert Delete Subscription trash buttons are absent in table
        const deleteSubBtns = utils.container.querySelectorAll('button[title*="Delete Subscription"]');
        expect(deleteSubBtns.length).toBe(0);

        snap('reception-shield-verified');
      };

      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts('reception', scenario));
      expect(b.snaps).toEqual(a.snaps);
    });

    it('shows delete client button and delete subscription buttons for owner', async () => {
      const scenario = async (utils, snap) => {
        const deleteClientBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Delete Client')
        );
        expect(deleteClientBtn).toBeTruthy();

        const deleteSubBtns = utils.container.querySelectorAll('button[title*="Delete Subscription"]');
        expect(deleteSubBtns.length).toBeGreaterThan(0);

        snap('owner-actions-verified');
      };

      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
    });
  });

  describe('Tab Navigation', () => {
    it('switches between Subscriptions, Payments, and Weight tabs identically', async () => {
      const scenario = async (utils, snap) => {
        const tabs = ['Payment History', 'Weight History', 'Subscriptions'];
        for (const tabName of tabs) {
          const tabBtn = Array.from(utils.container.querySelectorAll('button')).find(
            (b) => b.textContent.trim() === tabName
          );
          expect(tabBtn).toBeTruthy();
          await act(async () => {
            fireEvent.click(tabBtn);
          });
          await flush();
          snap(`tab-${tabName.replace(/\s+/g, '-').toLowerCase()}`);
        }
      };

      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
    });
  });

  describe('Edit Profile Modal', () => {
    it('opens edit modal, modifies phone and medical details, and submits identically', async () => {
      const scenario = async (utils, snap) => {
        const editBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Edit') && !b.textContent.includes('Subscription')
        );
        expect(editBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(editBtn);
        });
        await flush();
        snap('edit-modal-open');

        // Modify phone
        const phoneInput = utils.container.querySelector('input[value="01000000001"]');
        expect(phoneInput).toBeTruthy();
        await act(async () => {
          fireEvent.change(phoneInput, { target: { value: '01099999999' } });
        });

        // Submit form
        const saveBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Save Changes')
        );
        expect(saveBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(saveBtn);
        });
        await flush();
        snap('edit-modal-submitted');
      };

      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Subscription Actions (Renew, Stacking & Receipt Print)', () => {
    it('opens renew modal, verifies stacking calculation, and submits with receipt print', async () => {
      const scenario = async (utils, snap) => {
        const renewBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Renew Subscription')
        );
        expect(renewBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(renewBtn);
        });
        await flush();
        snap('renew-modal-open');

        // Click Save & Print
        const printBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Save & Print')
        );
        expect(printBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(printBtn);
        });
        await flush();
        snap('renew-saved-printed');
      };

      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Freeze & Unfreeze Membership', () => {
    it('opens freeze modal, selects indefinite mode, and submits freeze identically', async () => {
      const scenario = async (utils, snap) => {
        const freezeBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Freeze Membership')
        );
        expect(freezeBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(freezeBtn);
        });
        await flush();
        snap('freeze-modal-open');

        // Select Indefinite mode
        const indefiniteBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Indefinite')
        );
        expect(indefiniteBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(indefiniteBtn);
        });

        // Fill reason
        const reasonArea = utils.container.querySelector('textarea[placeholder*="Medical"]');
        expect(reasonArea).toBeTruthy();
        await act(async () => {
          fireEvent.change(reasonArea, { target: { value: 'Travel abroad' } });
        });

        // Submit freeze
        const confirmFreezeBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Freeze Membership') && b.type !== 'button'
        );
        expect(confirmFreezeBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(confirmFreezeBtn);
        });
        await flush();
        snap('freeze-submitted');
      };

      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });

    it('unfreezes membership when already frozen', async () => {
      const frozenApiResults = {
        ...fixtures.apiResults,
        'clients.getById': {
          success: true,
          client: {
            ...fixtures.apiResults['clients.getById'].client,
            activeSubscription: {
              ...fixtures.apiResults['clients.getById'].client.activeSubscription,
              status: 'frozen',
              freeze_reason: 'Injured knee',
              freeze_mode: 'timed',
              freeze_end_date: '2026-11-20'
            }
          }
        }
      };

      const scenario = async (utils, snap) => {
        const unfreezeBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('UNFREEZE MEMBERSHIP')
        );
        expect(unfreezeBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(unfreezeBtn);
        });
        await flush();
        snap('unfreeze-clicked');
      };

      const customOpts = (role) => () => ({
        route: '/clients/1',
        path: '/clients/:id',
        session: fixtures.sessionFor(role),
        api: makeApi(frozenApiResults),
        scenario,
      });

      const { a, b } = await compareTrees(baselineProfile, currentProfile, customOpts('owner'));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Edit Subscription Modal', () => {
    it('opens edit subscription modal, adjusts price/notes and saves identically', async () => {
      const scenario = async (utils, snap) => {
        const editSubBtn = utils.container.querySelector('button[title*="Edit Subscription"]');
        expect(editSubBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(editSubBtn);
        });
        await flush();
        snap('edit-sub-modal-open');

        const noteInput = utils.container.querySelector('input[placeholder*="Upgraded package"]');
        expect(noteInput).toBeTruthy();
        await act(async () => {
          fireEvent.change(noteInput, { target: { value: 'Price corrected' } });
        });

        const saveChangesBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Save Changes')
        );
        expect(saveChangesBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(saveChangesBtn);
        });
        await flush();
        snap('edit-sub-saved');
      };

      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Delete Subscription Modal (Owner Only)', () => {
    it('prompts delete subscription confirmation modal and calls subscriptions.delete', async () => {
      const scenario = async (utils, snap) => {
        const deleteSubBtn = utils.container.querySelector('button[title*="Delete Subscription"]');
        expect(deleteSubBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(deleteSubBtn);
        });
        await flush();
        snap('delete-sub-modal-open');

        const confirmBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Confirm Delete')
        );
        expect(confirmBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(confirmBtn);
        });
        await flush();
        snap('delete-sub-confirmed');
      };

      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Delete Client Modal (Owner Only)', () => {
    it('prompts delete client modal, toggles purge financials, and submits', async () => {
      const scenario = async (utils, snap) => {
        const deleteClientBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Delete Client')
        );
        expect(deleteClientBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(deleteClientBtn);
        });
        await flush();
        snap('delete-client-modal-open');

        // Toggle purge financials checkbox
        const purgeCheckbox = utils.container.querySelector('input[type="checkbox"]');
        expect(purgeCheckbox).toBeTruthy();
        await act(async () => {
          fireEvent.click(purgeCheckbox);
        });

        const confirmBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Confirm Delete')
        );
        expect(confirmBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(confirmBtn);
        });
        await flush();
        snap('delete-client-confirmed');
      };

      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Reprint Payment Receipt', () => {
    it('switches to payments tab and calls print.receipt on reprint click', async () => {
      const scenario = async (utils, snap) => {
        const paymentsTab = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.trim() === 'Payment History'
        );
        await act(async () => {
          fireEvent.click(paymentsTab);
        });
        await flush();
        snap('payments-tab-active');

        const reprintBtn = utils.container.querySelector('button[title="Reprint Receipt"]');
        expect(reprintBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(reprintBtn);
        });
        await flush();
        snap('receipt-reprinted');
      };

      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Delete Body Progress Log', () => {
    it('switches to weight tab, confirms deletion, and calls bodyProgress.delete', async () => {
      vi.spyOn(window, 'confirm').mockReturnValue(true);

      const scenario = async (utils, snap) => {
        const weightTab = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.trim() === 'Weight History'
        );
        await act(async () => {
          fireEvent.click(weightTab);
        });
        await flush();
        snap('weight-tab-active');

        const deleteLogBtn = utils.container.querySelector('tbody tr td button');
        expect(deleteLogBtn).toBeTruthy();

        await act(async () => {
          fireEvent.click(deleteLogBtn);
        });
        await flush();
        snap('body-progress-deleted');
      };

      const { a, b } = await compareTrees(baselineProfile, currentProfile, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });
});
