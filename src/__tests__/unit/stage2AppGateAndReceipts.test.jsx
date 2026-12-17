import React from 'react';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, screen, act, waitFor } from '@testing-library/react';
import { AuthContext } from '../../context/AuthContext';
import { AppGate } from '../../app/AppGate';
import { OwnerLicenseBanner } from '../../components/OwnerLicenseBanner';
import { ReceiptBrandingTab } from '../../features/settings/receipt/ReceiptBrandingTab';
import { useReceiptBranding } from '../../features/settings/hooks/useReceiptBranding';

const require = createRequire(import.meta.url);
const { getBranding, VALID_PAPER_SIZES, POWERED_BY_LABEL } = require('../../../electron/printing/brandingProvider');
const { buildReceiptHtml } = require('../../../electron/printing/receiptTemplate');
const { buildPrintJobOptions } = require('../../../electron/printing/printWindow');
const { createReceiptBrandingService } = require('../../../electron/services/receiptBranding.service');
const { createReceiptService } = require('../../../electron/services/receipt.service');
const { createZipBackupService } = require('../../../electron/services/backup/zipBackup.service');
const AdmZip = require('adm-zip');

function setupWindowApi(overrides = {}) {
  const api = {
    license: {
      getStatus: vi.fn().mockResolvedValue({ state: 'ACTIVE', allowAppAccess: true }),
      activate: vi.fn().mockResolvedValue({ success: true, status: { state: 'ACTIVE', allowAppAccess: true } }),
      heartbeat: vi.fn().mockResolvedValue({ ok: true, status: { state: 'ACTIVE', allowAppAccess: true } }),
      getOwnerBanner: vi.fn().mockResolvedValue(null),
      onStatusChanged: vi.fn().mockReturnValue(() => {}),
      ...(overrides.license || {})
    },
    backup: {
      exportFull: vi.fn().mockResolvedValue({ success: true, fileName: 'gym-backup.zip' }),
      ...(overrides.backup || {})
    },
    settings: {
      getReceiptBranding: vi.fn().mockResolvedValue({
        success: true,
        gymName: 'Iron House',
        effectiveGymName: 'Iron House',
        gymContact: '01099998888',
        paperSize: '80mm',
        logoFilename: '',
        logoDataUri: ''
      }),
      saveReceiptBranding: vi.fn().mockResolvedValue({
        success: true,
        gymName: 'Iron House',
        effectiveGymName: 'Iron House',
        gymContact: '01099998888',
        paperSize: 'A4',
        logoFilename: '',
        logoDataUri: ''
      }),
      uploadReceiptLogo: vi.fn().mockResolvedValue({
        success: true,
        gymName: 'Iron House',
        effectiveGymName: 'Iron House',
        gymContact: '01099998888',
        paperSize: '80mm',
        logoFilename: 'receipt-logo.png',
        logoDataUri: 'data:image/png;base64,iVBORw0KGgo='
      }),
      removeReceiptLogo: vi.fn().mockResolvedValue({
        success: true,
        gymName: 'Iron House',
        effectiveGymName: 'Iron House',
        gymContact: '01099998888',
        paperSize: '80mm',
        logoFilename: '',
        logoDataUri: ''
      }),
      ...(overrides.settings || {})
    }
  };
  window.electronAPI = api;
  return api;
}

describe('Phase S2.4 AppGate, OwnerLicenseBanner, & Multi-Paper Receipt Branding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('AppGate UI & Recovery Invariant', () => {
    it('renders children directly for ACTIVE, EXPIRING_SOON, and GRACE_PERIOD states', async () => {
      for (const state of ['ACTIVE', 'EXPIRING_SOON', 'GRACE_PERIOD']) {
        setupWindowApi({
          license: {
            getStatus: vi.fn().mockResolvedValue({ state, allowAppAccess: true })
          }
        });
        const { unmount } = render(
          <AppGate>
            <div data-testid="protected-app">Unlocked Content ({state})</div>
          </AppGate>
        );
        await waitFor(() => expect(screen.getByTestId('protected-app')).toBeTruthy());
        unmount();
      }
    });

    it('renders activation form on NO_LICENSE and supports TRANSFER_REQUIRED flow', async () => {
      const activateMock = vi
        .fn()
        .mockResolvedValueOnce({
          success: false,
          code: 'TRANSFER_REQUIRED',
          activeDeviceLabel: 'DESKTOP-RECEPTION',
          remainingTransfers: 2,
          maxTransfers: 2
        })
        .mockResolvedValueOnce({
          success: true,
          transferred: true,
          status: { state: 'ACTIVE', allowAppAccess: true }
        });

      setupWindowApi({
        license: {
          getStatus: vi.fn().mockResolvedValue({ state: 'NO_LICENSE', allowAppAccess: false }),
          activate: activateMock
        }
      });

      render(
        <AppGate>
          <div data-testid="protected-app">Main Routes</div>
        </AppGate>
      );

      await waitFor(() => expect(screen.getByText('Activate WATAR')).toBeTruthy());
      expect(screen.queryByTestId('protected-app')).toBeNull();

      fireEvent.change(screen.getByPlaceholderText('owner@gym.com'), { target: { value: 'owner@iron.com' } });
      fireEvent.change(screen.getByPlaceholderText('Enter password'), { target: { value: 'Secret123!' } });
      fireEvent.click(screen.getByRole('button', { name: 'Activate License' }));

      await waitFor(() => expect(screen.getByText('License Active on Another Device')).toBeTruthy());
      expect(screen.getByText('DESKTOP-RECEPTION')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Confirm Transfer to This PC' }));

      await waitFor(() => expect(screen.getByTestId('protected-app')).toBeTruthy());
      expect(activateMock).toHaveBeenNthCalledWith(1, {
        email: 'owner@iron.com',
        password: 'Secret123!',
        confirmTransfer: false
      });
      expect(activateMock).toHaveBeenNthCalledWith(2, {
        email: 'owner@iron.com',
        password: 'Secret123!',
        confirmTransfer: true
      });
    });

    it('renders lock screen with working Export Full Backup (ZIP) button across ALL post-activation lock states', async () => {
      for (const state of ['CLOCK_TAMPERED', 'LEASE_EXPIRED', 'FROZEN', 'SUSPENDED', 'EXPIRED']) {
        const exportMock = vi.fn().mockResolvedValue({ success: true, fileName: `backup-${state}.zip` });
        setupWindowApi({
          license: {
            getStatus: vi.fn().mockResolvedValue({ state, allowAppAccess: false })
          },
          backup: {
            exportFull: exportMock
          }
        });

        const { unmount } = render(
          <AppGate>
            <div data-testid="protected-app">Hidden Routes</div>
          </AppGate>
        );

        await waitFor(() => expect(screen.getByRole('button', { name: /Export Full Backup \(ZIP\)/i })).toBeTruthy());
        expect(screen.queryByTestId('protected-app')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: /Export Full Backup \(ZIP\)/i }));

        await waitFor(() => expect(exportMock).toHaveBeenCalledWith({ userRole: 'owner' }));
        await waitFor(() => expect(screen.getByText(`Full backup exported to backup-${state}.zip.`)).toBeTruthy());
        unmount();
      }
    });
  });

  describe('OwnerLicenseBanner Role & Behavior Gating', () => {
    it('strictly hides banner for reception users', async () => {
      const api = setupWindowApi({
        license: {
          getOwnerBanner: vi.fn().mockResolvedValue({ type: 'grace_period', graceDaysRemaining: 4 })
        }
      });

      const { container } = render(
        <AuthContext.Provider value={{ user: { id: 2, role: 'reception', fullName: 'Sara' } }}>
          <OwnerLicenseBanner />
        </AuthContext.Provider>
      );

      await act(async () => {});
      expect(container.innerHTML).toBe('');
      expect(api.license.getOwnerBanner).not.toHaveBeenCalled();
    });

    it('renders dismissible expiring_soon banner for owner and hides on dismiss', async () => {
      setupWindowApi({
        license: {
          getOwnerBanner: vi.fn().mockResolvedValue({
            type: 'expiring_soon',
            ownerOnly: true,
            daysRemaining: 3
          })
        }
      });

      render(
        <AuthContext.Provider value={{ user: { id: 1, role: 'owner', fullName: 'Owner' } }}>
          <OwnerLicenseBanner />
        </AuthContext.Provider>
      );

      await waitFor(() => expect(screen.getByText(/License Expiring Soon/i)).toBeTruthy());
      const dismissBtn = screen.getByRole('button', { name: /Dismiss license expiration warning/i });
      fireEvent.click(dismissBtn);
      expect(screen.queryByText(/License Expiring Soon/i)).toBeNull();
    });

    it('renders persistent grace_period banner for owner without dismiss button', async () => {
      setupWindowApi({
        license: {
          getOwnerBanner: vi.fn().mockResolvedValue({
            type: 'grace_period',
            ownerOnly: true,
            graceDaysRemaining: 5,
            graceDaysTotal: 7
          })
        }
      });

      render(
        <AuthContext.Provider value={{ user: { id: 1, role: 'owner', fullName: 'Owner' } }}>
          <OwnerLicenseBanner />
        </AuthContext.Provider>
      );

      await waitFor(() => expect(screen.getByText(/Grace Period Active/i)).toBeTruthy());
      expect(screen.queryByRole('button', { name: /Dismiss/i })).toBeNull();
    });
  });

  describe('Multi-Paper Receipt Branding, Printing & ZIP Backup Integration', () => {
    let tempDir;

    beforeEach(() => {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'watar-s24-'));
    });

    afterEach(() => {
      fs.rmSync(tempDir, { recursive: true, force: true });
    });

    it('generates distinct @page HTML for 80mm, 58mm, A5, and A4 dual-copy with Powered by WATAR', () => {
      expect(POWERED_BY_LABEL).toBe('Powered by WATAR');
      expect(VALID_PAPER_SIZES).toEqual(['80mm', '58mm', 'A5', 'A4']);

      const sampleReceipt = {
        payment_id: '77',
        client_name: 'Omar Adel',
        client_code: 'AG-0077',
        client_phone: '01012345678',
        package_name: 'VIP Quarter',
        planPrice: 1200,
        paidAmount: 1000,
        remainingAmount: 200,
        start_date: '2026-11-01',
        end_date: '2027-02-01',
        payment_date: '2026-11-01'
      };

      const logo = 'data:image/png;base64,AAAA';

      const html80 = buildReceiptHtml('', sampleReceipt, logo, {
        gymName: 'Titan Gym',
        gymContact: '01000001111',
        paperSize: '80mm'
      });
      expect(html80).toContain('@page { size: 80mm auto; margin: 2mm; }');
      expect(html80).toContain('grayscale(100%) contrast(160%)');
      expect(html80).toContain('Titan Gym');
      expect(html80).toContain('01000001111');
      expect(html80).toContain(POWERED_BY_LABEL);

      const html58 = buildReceiptHtml('', sampleReceipt, logo, {
        gymName: 'Titan Gym',
        paperSize: '58mm'
      });
      expect(html58).toContain('@page { size: 58mm auto; margin: 2mm; }');
      expect(html58).toContain('grayscale(100%) contrast(160%)');
      expect(html58).toContain(POWERED_BY_LABEL);

      const htmlA5 = buildReceiptHtml('', sampleReceipt, logo, {
        gymName: 'Titan Gym',
        paperSize: 'A5'
      });
      expect(htmlA5).toContain('@page { size: A5 portrait; margin: 6mm; }');
      expect(htmlA5).not.toContain('Gym Archive Copy');
      expect(htmlA5).toContain(POWERED_BY_LABEL);

      const htmlA4 = buildReceiptHtml('', sampleReceipt, logo, {
        gymName: 'Titan Gym',
        paperSize: 'A4'
      });
      expect(htmlA4).toContain('@page { size: A4 portrait; margin: 6mm; }');
      expect(htmlA4).toContain('Member Copy');
      expect(htmlA4).toContain('Gym Archive Copy');
      expect(htmlA4).toContain('Cut Here');
      expect(htmlA4).toContain(POWERED_BY_LABEL);

      expect(buildPrintJobOptions({ paperSize: 'A4' }).pageSize).toBe('A4');
      expect(buildPrintJobOptions({ paperSize: '58mm' }).pageSize).toEqual({ width: 58000, height: 297000 });
      expect(getBranding({}).paperSize).toBe('80mm');
    });

    it('validates logo upload (PNG/JPG/WebP <= 2MB), persists settings, passes paperSize to printHtml, and backs up + restores branding', async () => {
      const kv = new Map();
      const fakeRepos = {
        appSettings: {
          getByKeys: (keys) => keys.map((k) => ({ key: k, value: kv.get(k) ?? '' })),
          setValue: (k, v) => kv.set(k, v)
        },
        backupData: {
          countClients: () => 5,
          getAllSettings: () => Object.fromEntries(kv.entries())
        }
      };

      const brandingSvc = createReceiptBrandingService({ repos: fakeRepos, userDataDir: tempDir });
      await brandingSvc.saveReceiptBranding({ gymName: 'Pulse Club', gymContact: '@pulseclub', paperSize: 'A4' });

      // Reject oversized file (> 2MB) and unsupported extension
      const bigFile = path.join(tempDir, 'huge.png');
      fs.writeFileSync(bigFile, Buffer.alloc(2 * 1024 * 1024 + 50));
      const bigRes = await brandingSvc.uploadReceiptLogo({ filePath: bigFile });
      expect(bigRes.success).toBe(false);

      const badExt = path.join(tempDir, 'notes.txt');
      fs.writeFileSync(badExt, 'not an image');
      const badRes = await brandingSvc.uploadReceiptLogo({ filePath: badExt });
      expect(badRes.success).toBe(false);

      // Valid PNG upload
      const goodLogo = path.join(tempDir, 'source-logo.png');
      fs.writeFileSync(goodLogo, Buffer.from('fake-png-bytes'));
      const upRes = await brandingSvc.uploadReceiptLogo({ filePath: goodLogo });
      expect(upRes.success).toBe(true);
      expect(upRes.logoFilename).toBe('receipt-logo.png');
      expect(upRes.logoDataUri).toMatch(/^data:image\/png;base64,/);

      // Receipt service prints using branding settings & paperSize
      const printHtmlMock = vi.fn().mockResolvedValue({ success: true });
      const receiptSvc = createReceiptService({
        repos: fakeRepos,
        receiptBrandingService: brandingSvc,
        printWindowAdapter: { printHtml: printHtmlMock }
      });
      await receiptSvc.printReceipt({ client_name: 'Karim', amount: 400 });
      expect(printHtmlMock).toHaveBeenCalledTimes(1);
      expect(printHtmlMock.mock.calls[0][1]).toEqual({ paperSize: 'A4' });
      expect(printHtmlMock.mock.calls[0][0]).toContain('Pulse Club');
      expect(printHtmlMock.mock.calls[0][0]).toContain('Member Copy');

      // ZIP Backup includes branding folder and restores it
      fs.writeFileSync(path.join(tempDir, 'watar.db'), 'sqlite-dummy');
      const zipPath = path.join(tempDir, 'full-backup.zip');
      const zipSvc = createZipBackupService({
        repos: fakeRepos,
        userDataDir: tempDir,
        verifyDatabaseIntegrity: () => true
      });
      await zipSvc.createBackupArchive(zipPath);

      const zipEntries = new AdmZip(zipPath).getEntries().map((e) => e.entryName.replace(/\\/g, '/'));
      expect(zipEntries.some((e) => e.includes('branding/receipt-logo.png'))).toBe(true);

      // Delete branding locally and restore from ZIP
      await brandingSvc.removeReceiptLogo();
      expect(fs.existsSync(path.join(tempDir, 'branding', 'receipt-logo.png'))).toBe(false);
      await zipSvc.restoreBackupArchive(zipPath);
      expect(fs.existsSync(path.join(tempDir, 'branding', 'receipt-logo.png'))).toBe(true);

      // Older ZIP without branding folder restores smoothly without crashing
      const legacyZipPath = path.join(tempDir, 'legacy-backup.zip');
      const legacyZip = new AdmZip();
      legacyZip.addFile('gym-pro.db', Buffer.from('legacy-sqlite'));
      legacyZip.writeZip(legacyZipPath);
      const legacyRestore = await zipSvc.restoreBackupArchive(legacyZipPath);
      expect(legacyRestore.success).toBe(true);
    });

    it('renders Owner-only ReceiptBrandingTab preview & hides completely for reception', async () => {
      setupWindowApi();

      function Harness({ isOwner }) {
        const hook = useReceiptBranding({ isOwner });
        React.useEffect(() => {
          hook.fetchReceiptBranding();
        }, []);
        return <ReceiptBrandingTab receiptBrandingHook={hook} isOwner={isOwner} />;
      }

      const { unmount, container } = render(<Harness isOwner={false} />);
      expect(container.innerHTML).toBe('');
      unmount();

      render(<Harness isOwner={true} />);
      await waitFor(() => expect(screen.getByDisplayValue('Iron House')).toBeTruthy());
      expect(screen.getByText('Powered by WATAR')).toBeTruthy();

      fireEvent.click(screen.getByText('A4 Dual Copy'));
      expect(screen.getByText('Member Copy')).toBeTruthy();
      expect(screen.getByText('Gym Archive Copy')).toBeTruthy();
    });
  });
});
