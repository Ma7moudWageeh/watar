import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, act } from '@testing-library/react';
import * as BaseAuth from '../../../.baseline/src/context/AuthContext.jsx';
import BaseSettings from '../../../.baseline/src/pages/Settings.jsx';
import * as CurAuth from '../../context/AuthContext.jsx';
import CurSettings from '../../pages/Settings.jsx';
import { compareTrees, makeApi, flush, wait } from '../helpers/diffKit.jsx';
import { fixtures } from '../helpers/fixtures.js';

const baselineSettings = { Page: BaseSettings, AuthProvider: BaseAuth.AuthProvider };
const currentSettings = { Page: CurSettings, AuthProvider: CurAuth.AuthProvider };

const treeOpts = (role = 'owner', scenario = null) => () => ({
  route: '/settings',
  path: '/settings',
  session: fixtures.sessionFor(role),
  api: makeApi(fixtures.apiResults),
  scenario,
});

describe('Settings Differential & Behavior Tests', () => {
  describe.each(['owner', 'reception'])('Initial Render - Role: %s', (role) => {
    it('renders identically on baseline vs current and makes identical API calls', async () => {
      const { a, b } = await compareTrees(baselineSettings, currentSettings, treeOpts(role));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Reception Shield Invariants', () => {
    it('strictly hides Backup and Staff tabs, Add Package button, and Action column for reception', async () => {
      const scenario = async (utils, snap) => {
        // Assert Staff View Read-Only banner is visible
        const banner = utils.container.querySelector('.bg-amber-500\\/10');
        expect(banner).toBeTruthy();
        expect(banner.textContent).toContain('You are logged in as Reception');

        // Assert Backup and Staff tabs are omitted
        const tabButtons = Array.from(utils.container.querySelectorAll('button')).map((b) => b.textContent.trim());
        expect(tabButtons.some((t) => t.includes('Backup & Data Export'))).toBe(false);
        expect(tabButtons.some((t) => t.includes('Staff & Accounts'))).toBe(false);

        // Assert Package Management and WhatsApp Templates tabs are present
        expect(tabButtons.some((t) => t.includes('Package Management'))).toBe(true);
        expect(tabButtons.some((t) => t.includes('WhatsApp Templates'))).toBe(true);

        // Assert Add Package CTA is omitted
        expect(tabButtons.some((t) => t.includes('Add Package'))).toBe(false);

        // Assert Actions table header is omitted
        const tableHeaders = Array.from(utils.container.querySelectorAll('th')).map((th) => th.textContent.trim());
        expect(tableHeaders).not.toContain('Actions');

        snap('reception-shield-verified');
      };

      const { a, b } = await compareTrees(baselineSettings, currentSettings, treeOpts('reception', scenario));
      expect(b.snaps).toEqual(a.snaps);
    });
  });

  describe('Tab Navigation (Owner)', () => {
    it('clicks through all tabs and snapshots each state identically', async () => {
      const scenario = async (utils, snap) => {
        // Initial snapshot: Packages tab
        snap('01-packages-tab');

        // Switch to Backup tab
        const backupTabBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Backup & Data Export')
        );
        expect(backupTabBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(backupTabBtn);
        });
        await flush();
        snap('02-backup-tab');

        // Switch to Staff tab
        const staffTabBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Staff & Accounts')
        );
        expect(staffTabBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(staffTabBtn);
        });
        await flush();
        snap('03-staff-tab');

        // Assert Invariant I5 on staff table: ID 1 has Protected label
        const protectedPill = Array.from(utils.container.querySelectorAll('span')).find((s) =>
          s.textContent.includes('Protected')
        );
        expect(protectedPill).toBeTruthy();

        // Switch to WhatsApp tab
        const waTabBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('WhatsApp Templates')
        );
        expect(waTabBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(waTabBtn);
        });
        await flush();
        snap('04-whatsapp-tab');

        // Switch back to Packages tab
        const pkgTabBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Package Management')
        );
        await act(async () => {
          fireEvent.click(pkgTabBtn);
        });
        await flush();
        snap('05-back-to-packages');
      };

      const { a, b } = await compareTrees(baselineSettings, currentSettings, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Package Management Operations (Owner)', () => {
    it('opens add package modal, fills form, and submits package creation identically', async () => {
      const scenario = async (utils, snap) => {
        const addPkgBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Add Package')
        );
        expect(addPkgBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(addPkgBtn);
        });
        await flush();
        snap('package-modal-open');

        // Fill form
        const titleInput = utils.container.querySelector('input[name="title"]');
        const daysInput = utils.container.querySelector('input[name="duration_days"]');
        const priceInput = utils.container.querySelector('input[name="default_price"]');
        const descInput = utils.container.querySelector('textarea[name="description"]');

        expect(titleInput).toBeTruthy();
        await act(async () => {
          fireEvent.change(titleInput, { target: { value: 'Annual Membership' } });
          fireEvent.change(daysInput, { target: { value: '365' } });
          fireEvent.change(priceInput, { target: { value: '3000' } });
          fireEvent.change(descInput, { target: { value: 'Full year access' } });
        });
        snap('package-form-filled');

        // Submit form
        const submitBtn = Array.from(utils.container.querySelectorAll('button[type="submit"]')).find((b) =>
          b.textContent.includes('Create Package') || b.textContent.includes('Save')
        );
        expect(submitBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(submitBtn);
        });
        await flush();
        snap('package-saved');
      };

      const { a, b } = await compareTrees(baselineSettings, currentSettings, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });

    it('toggles package active status identically', async () => {
      const scenario = async (utils, snap) => {
        const toggleBtn = utils.container.querySelector('button[title="Deactivate"], button[title="Activate"]');
        expect(toggleBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(toggleBtn);
        });
        await flush();
        snap('package-toggled');
      };

      const { a, b } = await compareTrees(baselineSettings, currentSettings, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });

    it('prompts delete package confirmation modal and confirms deletion identically', async () => {
      const scenario = async (utils, snap) => {
        const deletePkgBtns = Array.from(utils.container.querySelectorAll('button')).filter((b) =>
          b.title === 'Delete Package'
        );
        expect(deletePkgBtns.length).toBeGreaterThan(0);
        await act(async () => {
          fireEvent.click(deletePkgBtns[0]);
        });
        await flush();
        snap('delete-package-modal-open');

        const confirmBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Confirm Delete')
        );
        expect(confirmBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(confirmBtn);
        });
        await flush();
        snap('delete-package-confirmed');
      };

      const { a, b } = await compareTrees(baselineSettings, currentSettings, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Staff Management Operations (Owner)', () => {
    it('opens add staff modal, fills form, and submits staff creation identically', async () => {
      const scenario = async (utils, snap) => {
        // Navigate to staff tab
        const staffTabBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Staff & Accounts')
        );
        await act(async () => {
          fireEvent.click(staffTabBtn);
        });
        await flush();

        // Open Add Staff modal
        const addStaffBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Add Staff Account')
        );
        expect(addStaffBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(addStaffBtn);
        });
        await flush();
        snap('add-staff-modal-open');

        // Fill form
        const nameInput = utils.container.querySelector('input[placeholder*="Mohamed Ali"]');
        const usernameInput = utils.container.querySelector('input[placeholder*="staff01"]');
        const passwordInput = utils.container.querySelector('input[placeholder*="Min. 6 characters"]');

        expect(nameInput).toBeTruthy();
        await act(async () => {
          fireEvent.change(nameInput, { target: { value: 'Karim Zaki' } });
          fireEvent.change(usernameInput, { target: { value: 'karim01' } });
          fireEvent.change(passwordInput, { target: { value: 'secretPass123' } });
        });
        snap('staff-form-filled');

        // Submit form
        const submitBtn = Array.from(utils.container.querySelectorAll('button[type="submit"]')).find((b) =>
          b.textContent.includes('Create Account')
        );
        expect(submitBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(submitBtn);
        });
        await flush();
        snap('staff-created');
      };

      const { a, b } = await compareTrees(baselineSettings, currentSettings, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });

    it('prompts delete staff confirmation and deletes staff account identically', async () => {
      const scenario = async (utils, snap) => {
        const staffTabBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Staff & Accounts')
        );
        await act(async () => {
          fireEvent.click(staffTabBtn);
        });
        await flush();

        // Target delete button on staff row id 2
        const deleteStaffBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.title?.includes('Delete Account')
        );
        expect(deleteStaffBtn).toBeTruthy();

        // Mock window.confirm
        const originalConfirm = window.confirm;
        window.confirm = () => true;

        try {
          await act(async () => {
            fireEvent.click(deleteStaffBtn);
          });
          await flush();
          snap('staff-deleted');
        } finally {
          window.confirm = originalConfirm;
        }
      };

      const { a, b } = await compareTrees(baselineSettings, currentSettings, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('WhatsApp Templates (Owner)', () => {
    it('modifies template and clicks Save Templates identically', async () => {
      const scenario = async (utils, snap) => {
        const waTabBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('WhatsApp Templates')
        );
        await act(async () => {
          fireEvent.click(waTabBtn);
        });
        await flush();

        const textareas = utils.container.querySelectorAll('textarea');
        expect(textareas.length).toBeGreaterThanOrEqual(4);

        await act(async () => {
          fireEvent.change(textareas[0], { target: { value: 'Updated Birthday message for {client_name}' } });
        });
        snap('wa-template-edited');

        const saveBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Save Templates')
        );
        expect(saveBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(saveBtn);
        });
        await flush();
        snap('wa-template-saved');
      };

      const { a, b } = await compareTrees(baselineSettings, currentSettings, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('Backup & Data Export Operations (Owner)', () => {
    it('triggers open folder, telegram test, data exports, and factory reset dialog identically', async () => {
      const scenario = async (utils, snap) => {
        const backupTabBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Backup & Data Export')
        );
        await act(async () => {
          fireEvent.click(backupTabBtn);
        });
        await flush();

        // Open backup folder
        const openFolderBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Open Folder in Explorer')
        );
        expect(openFolderBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(openFolderBtn);
        });
        await flush();
        snap('backup-folder-opened');

        // Test Telegram connection
        const testTelegramBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Send Test Backup Now') || b.textContent.includes('Test Connection')
        );
        expect(testTelegramBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(testTelegramBtn);
        });
        await flush();
        snap('telegram-tested');

        // Export Clients CSV
        const exportClientsBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Export Clients Roster') || b.textContent.includes('Export Clients')
        );
        expect(exportClientsBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(exportClientsBtn);
        });
        await flush();
        snap('clients-csv-exported');

        // Factory Reset Danger Modal
        const wipeDataBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Reset All Data') || b.textContent.includes('Wipe All Data')
        );
        expect(wipeDataBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(wipeDataBtn);
        });
        await flush();
        snap('factory-reset-modal-opened');

        // Type confirmation phrase
        const phraseInput = utils.container.querySelector('input[placeholder="DELETE ALL DATA"]');
        expect(phraseInput).toBeTruthy();
        await act(async () => {
          fireEvent.change(phraseInput, { target: { value: 'DELETE ALL DATA' } });
        });
        snap('factory-reset-phrase-typed');

        // Click confirm wipe
        const confirmWipeBtn = Array.from(utils.container.querySelectorAll('button')).find(
          (b) => b.textContent.includes('Wipe All Data') && b.closest('.fixed')
        );
        expect(confirmWipeBtn).toBeTruthy();
        expect(confirmWipeBtn.disabled).toBe(false);
        await act(async () => {
          fireEvent.click(confirmWipeBtn);
        });
        await flush();
        snap('factory-reset-confirmed');
      };

      const { a, b } = await compareTrees(baselineSettings, currentSettings, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('System Information & Release Notes', () => {
    it('opens release notes modal on clicking view release notes', async () => {
      const scenario = async (utils, snap) => {
        const releaseNotesBtn = Array.from(utils.container.querySelectorAll('button')).find((b) =>
          b.textContent.includes('Release Notes')
        );
        expect(releaseNotesBtn).toBeTruthy();
        await act(async () => {
          fireEvent.click(releaseNotesBtn);
        });
        await flush();
        snap('release-notes-modal-open');
      };

      const { a, b } = await compareTrees(baselineSettings, currentSettings, treeOpts('owner', scenario));
      expect(b.snaps).toEqual(a.snaps);
    });
  });
});
