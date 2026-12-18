import React from 'react';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, screen, act, waitFor } from '@testing-library/react';
import { AuthContext } from '../../context/AuthContext';
import { UpdaterProvider } from '../../context/UpdaterContext';
import { AdminMessagesProvider } from '../../context/AdminMessagesContext';
import UpdateNotification from '../../components/UpdateNotification';
import TopNav from '../../components/layout/TopNav';
import AdminUrgentBanner from '../../components/AdminUrgentBanner';
import AppShell, { LAST_SEEN_KEY, resolveWhatsNewStartup } from '../../components/layout/AppShell';
import { CHANGELOG_DATA } from '../../utils/changelog';
import packageJson from '../../../package.json';

const require = createRequire(import.meta.url);
const nodeCrypto = require('crypto');
const {
  createAdminMessagesStore,
  ADMIN_MESSAGE_TTL_MS,
} = require('../../../electron/licensing/adminMessagesStore');
const { createVaultStorage } = require('../../../electron/licensing/vaultStorage');
const tokenVerifierBase = require('../../../electron/licensing/tokenVerifier');
const { createMonotonicClock } = require('../../../electron/licensing/monotonicClock');
const licenseEvaluator = require('../../../electron/licensing/licenseEvaluator');
const { createLicenseApiClient } = require('../../../electron/licensing/licenseApiClient');
const { createLicenseService } = require('../../../electron/licensing/licenseService');

function makeUpdaterHarness() {
  const listeners = {
    available: [],
    progress: [],
    downloaded: [],
    error: [],
  };
  const api = {
    check: vi.fn(),
    download: vi.fn(),
    quitAndInstall: vi.fn(),
    onUpdateAvailable: vi.fn((cb) => {
      listeners.available.push(cb);
      return () => {
        listeners.available = listeners.available.filter((f) => f !== cb);
      };
    }),
    onDownloadProgress: vi.fn((cb) => {
      listeners.progress.push(cb);
      return () => {
        listeners.progress = listeners.progress.filter((f) => f !== cb);
      };
    }),
    onUpdateDownloaded: vi.fn((cb) => {
      listeners.downloaded.push(cb);
      return () => {
        listeners.downloaded = listeners.downloaded.filter((f) => f !== cb);
      };
    }),
    onError: vi.fn((cb) => {
      listeners.error.push(cb);
      return () => {
        listeners.error = listeners.error.filter((f) => f !== cb);
      };
    }),
  };
  return {
    api,
    emitAvailable: (data) => listeners.available.forEach((fn) => fn(data)),
    emitProgress: (data) => listeners.progress.forEach((fn) => fn(data)),
    emitDownloaded: (data) => listeners.downloaded.forEach((fn) => fn(data)),
    emitError: (err) => listeners.error.forEach((fn) => fn(err)),
  };
}

describe('Batch 2: WhatsNewModal First-Install Suppression & Clean v1.0.0 Changelog', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('contains clean WATAR changelog led by current version with zero legacy versions', () => {
    expect(CHANGELOG_DATA.length).toBeGreaterThanOrEqual(1);
    expect(CHANGELOG_DATA[0].version).toBe(packageJson.version);
    expect(JSON.stringify(CHANGELOG_DATA)).not.toContain('1.0.17');
    expect(JSON.stringify(CHANGELOG_DATA)).not.toContain('Alpha Gym');
  });

  it('silently stores current version on fresh install and does NOT auto-open WhatsNewModal', async () => {
    const updater = makeUpdaterHarness();
    window.electronAPI = {
      updater: updater.api,
      license: {
        getOwnerBanner: vi.fn().mockResolvedValue(null),
        onStatusChanged: vi.fn().mockReturnValue(() => {}),
        getAdminMessages: vi.fn().mockResolvedValue({ messages: [], readIds: [], dismissedBannerIds: [] }),
        markAdminMessageRead: vi.fn().mockResolvedValue({}),
        dismissAdminBanner: vi.fn().mockResolvedValue({}),
        onMessagesUpdated: vi.fn().mockReturnValue(() => {}),
      },
    };

    expect(localStorage.getItem(LAST_SEEN_KEY)).toBeNull();
    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ user: { id: 1, role: 'owner', fullName: 'Admin' }, logout: vi.fn() }}>
          <UpdaterProvider>
            <AdminMessagesProvider>
              <AppShell />
            </AdminMessagesProvider>
          </UpdaterProvider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(localStorage.getItem(LAST_SEEN_KEY)).toBe(packageJson.version));
    expect(screen.queryByText('ما الجديد في هذا التحديث')).toBeNull();
  });

  it('auto-opens WhatsNewModal on version bump when watar_last_seen_version already existed', async () => {
    localStorage.setItem(LAST_SEEN_KEY, '0.9.9');
    expect(resolveWhatsNewStartup(localStorage, '1.0.0')).toBe(true);

    const updater = makeUpdaterHarness();
    window.electronAPI = {
      updater: updater.api,
      license: {
        getOwnerBanner: vi.fn().mockResolvedValue(null),
        onStatusChanged: vi.fn().mockReturnValue(() => {}),
        getAdminMessages: vi.fn().mockResolvedValue({ messages: [], readIds: [], dismissedBannerIds: [] }),
        markAdminMessageRead: vi.fn().mockResolvedValue({}),
        dismissAdminBanner: vi.fn().mockResolvedValue({}),
        onMessagesUpdated: vi.fn().mockReturnValue(() => {}),
      },
    };

    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ user: { id: 1, role: 'owner', fullName: 'Admin' }, logout: vi.fn() }}>
          <UpdaterProvider>
            <AdminMessagesProvider>
              <AppShell />
            </AdminMessagesProvider>
          </UpdaterProvider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('ما الجديد في هذا التحديث')).toBeTruthy());
    fireEvent.click(screen.getByText('فهمت ذلك'));
    expect(localStorage.getItem(LAST_SEEN_KEY)).toBe(packageJson.version);
    expect(screen.queryByText('ما الجديد في هذا التحديث')).toBeNull();
  });
});

describe('Batch 2: Admin Messages Persistence, Heartbeat Sync & Reception Shield', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'watar-admin-msg-'));
    localStorage.clear();
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('persists heartbeat messages to admin-messages.json and filters owner_only vs all_staff strictly', async () => {
    const filePath = path.join(tempDir, 'admin-messages.json');
    const store1 = createAdminMessagesStore({ storagePath: filePath });

    const { publicKey, privateKey } = nodeCrypto.generateKeyPairSync('ed25519');
    const privateDer = privateKey.export({ type: 'pkcs8', format: 'der' });
    const publicPem = publicKey.export({ type: 'spki', format: 'pem' }).trim();
    const t0 = '2026-12-18T10:00:00.000Z';

    async function sign(payload) {
      const key = await globalThis.crypto.subtle.importKey('pkcs8', privateDer, { name: 'Ed25519' }, false, ['sign']);
      const b64u = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
      const sig = Buffer.from(await globalThis.crypto.subtle.sign('Ed25519', key, Buffer.from(b64u, 'utf8'))).toString('base64url');
      return `${b64u}.${sig}`;
    }

    const reg = new Map();
    const vaultStorage = createVaultStorage({
      registryAdapter: {
        async readValue(k, v) { return reg.get(`${k}::${v}`) ?? null; },
        async writeValue(k, v, d) { reg.set(`${k}::${v}`, String(d)); },
        async clearValue(k, v) { reg.delete(`${k}::${v}`); },
      },
      safeStorageAdapter: {
        isEncryptionAvailable: () => true,
        encryptString: (s) => Buffer.from(s, 'utf8'),
        decryptString: (b) => Buffer.from(b).toString('utf8'),
      },
    });

    const heartbeatMessages = [
      {
        id: 'msg-owner-urgent',
        title: 'Renewal Reminder',
        body: 'Owner billing message',
        audience_role: 'owner_only',
        is_urgent: true,
        created_at: '2026-12-18T10:00:00.000Z',
      },
      {
        id: 'msg-staff-info',
        title: 'System Notice',
        body: 'Visible to everyone',
        audience_role: 'all_staff',
        is_urgent: false,
        created_at: '2026-12-18T09:00:00.000Z',
      },
    ];

    const fetchImpl = async (url, init) => {
      const body = JSON.parse(init.body);
      const token = await sign({
        ver: 1,
        gym_id: '11111111-1111-4111-8111-111111111111',
        session_id: '22222222-2222-4222-8222-222222222222',
        installation_id: body.installation_id,
        status: 'active',
        plan_type: 'monthly',
        subscription_ends_at: '2027-01-18T10:00:00.000Z',
        grace_period_days: 3,
        lease_ends_at: '2027-01-01T10:00:00.000Z',
        server_utc: t0,
        iat: Math.floor(Date.parse(t0) / 1000),
      });
      if (url.endsWith('/license-heartbeat')) {
        return new Response(JSON.stringify({ success: true, token, messages: heartbeatMessages }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true, token }), { status: 200 });
    };

    const service = createLicenseService({
      vaultStorage,
      tokenVerifier: { verifyLeaseToken: (t, id) => tokenVerifierBase.verifyLeaseToken(t, id, { publicKey: publicPem }) },
      monotonicClock: createMonotonicClock({ vaultStorage, nowFn: () => Date.parse(t0), hrtimeFn: () => 0n }),
      licenseEvaluator,
      apiClient: createLicenseApiClient({ supabaseUrl: 'https://example.supabase.co', fetchImpl }),
      adminMessagesStore: store1,
      clockIntervalMs: 0,
      heartbeatIntervalMs: 0,
    });

    const msgEvents = [];
    service.onMessagesUpdated((p) => msgEvents.push(p));

    await service.activate({ email: 'owner@watar.test', password: 'pw' });
    const hb = await service.heartbeat();
    expect(hb.ok).toBe(true);
    expect(msgEvents).toHaveLength(1);
    expect(fs.existsSync(filePath)).toBe(true);

    // Owner sees both messages; reception ONLY sees all_staff
    const ownerView = service.getAdminMessages('owner');
    expect(ownerView.messages.map((m) => m.id)).toEqual(['msg-owner-urgent', 'msg-staff-info']);

    const receptionView = service.getAdminMessages('reception');
    expect(receptionView.messages.map((m) => m.id)).toEqual(['msg-staff-info']);

    // Mark read & dismiss banner persist across fresh store reload (offline restart)
    service.markAdminMessageRead('msg-staff-info');
    service.dismissAdminBanner('msg-owner-urgent');

    const reloadedStore = createAdminMessagesStore({ storagePath: filePath });
    const reloadedOwner = reloadedStore.getForRole('owner');
    expect(reloadedOwner.messages).toHaveLength(2);
    expect(reloadedOwner.readIds).toEqual(['msg-staff-info']);
    expect(reloadedOwner.dismissedBannerIds).toEqual(['msg-owner-urgent']);
  });

  it('auto-expires admin messages after 7 days both on heartbeat sync and offline reads', () => {
    const filePath = path.join(tempDir, 'ttl-messages.json');
    let nowMs = Date.parse('2026-12-18T12:00:00.000Z');
    const DAY = 24 * 60 * 60 * 1000;
    expect(ADMIN_MESSAGE_TTL_MS).toBe(7 * DAY);

    const store = createAdminMessagesStore({
      storagePath: filePath,
      nowFn: () => nowMs,
    });

    const syncRes = store.syncFromHeartbeat([
      {
        id: 'msg-fresh',
        title: 'Fresh',
        body: 'Created 2 days ago',
        audience_role: 'all_staff',
        is_urgent: false,
        created_at: new Date(nowMs - 2 * DAY).toISOString(),
      },
      {
        id: 'msg-boundary',
        title: 'Boundary',
        body: 'Created exactly 7 days ago',
        audience_role: 'owner_only',
        is_urgent: true,
        created_at: new Date(nowMs - 7 * DAY).toISOString(),
      },
      {
        id: 'msg-old',
        title: 'Old',
        body: 'Created 8 days ago',
        audience_role: 'all_staff',
        is_urgent: false,
        created_at: new Date(nowMs - 8 * DAY).toISOString(),
      },
    ]);

    expect(syncRes.state.messages.map((m) => m.id)).toEqual(['msg-fresh']);
    expect(store.getState().messages.map((m) => m.id)).toEqual(['msg-fresh']);
    expect(store.getForRole('owner').messages.map((m) => m.id)).toEqual(['msg-fresh']);

    // Advance 6 days offline (msg-fresh is now 8 days old >= 7 days)
    nowMs += 6 * DAY;
    expect(store.getState().messages).toEqual([]);
    expect(store.getForRole('owner').messages).toEqual([]);
    expect(store.getForRole('reception').messages).toEqual([]);
  });

  it('enforces Reception Shield in UI and keeps urgent message in dropdown after banner dismiss', async () => {
    const updater = makeUpdaterHarness();
    const rawMessages = [
      {
        id: 'owner-urgent-1',
        title: 'Owner Urgent Billing',
        body: 'Private owner message',
        audience_role: 'owner_only',
        is_urgent: true,
        created_at: '2026-12-18T10:00:00.000Z',
      },
      {
        id: 'staff-msg-1',
        title: 'All Staff Announcement',
        body: 'Maintenance tonight',
        audience_role: 'all_staff',
        is_urgent: false,
        created_at: '2026-12-18T09:00:00.000Z',
      },
    ];

    const dismissMock = vi.fn().mockResolvedValue({});
    const markReadMock = vi.fn().mockResolvedValue({});

    window.electronAPI = {
      updater: updater.api,
      license: {
        getAdminMessages: vi.fn().mockResolvedValue({
          messages: rawMessages,
          readIds: [],
          dismissedBannerIds: [],
        }),
        markAdminMessageRead: markReadMock,
        dismissAdminBanner: dismissMock,
        onMessagesUpdated: vi.fn().mockReturnValue(() => {}),
      },
    };

    // 1. Reception user NEVER sees owner_only urgent banner or message
    const { unmount } = render(
      <MemoryRouter>
        <AuthContext.Provider value={{ user: { id: 2, role: 'reception', fullName: 'Rec' }, logout: vi.fn() }}>
          <UpdaterProvider>
            <AdminMessagesProvider>
              <TopNav />
              <AdminUrgentBanner />
            </AdminMessagesProvider>
          </UpdaterProvider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(window.electronAPI.license.getAdminMessages).toHaveBeenCalled());
    expect(screen.queryByTestId('admin-urgent-banner')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'System Notices and Updates' }));
    expect(screen.getByText('All Staff Announcement')).toBeTruthy();
    expect(screen.queryByText('Owner Urgent Billing')).toBeNull();
    unmount();

    // 2. Owner sees urgent banner; dismissing hides banner permanently while keeping message in dropdown
    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ user: { id: 1, role: 'owner', fullName: 'Owner' }, logout: vi.fn() }}>
          <UpdaterProvider>
            <AdminMessagesProvider>
              <TopNav />
              <AdminUrgentBanner />
            </AdminMessagesProvider>
          </UpdaterProvider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByTestId('admin-urgent-banner')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss urgent WATAR notice' }));
    expect(dismissMock).toHaveBeenCalledWith('owner-urgent-1');
    expect(screen.queryByTestId('admin-urgent-banner')).toBeNull();

    // Message still readable inside bell dropdown + Mark as Read works
    fireEvent.click(screen.getByRole('button', { name: 'System Notices and Updates' }));
    expect(screen.getByText('Owner Urgent Billing')).toBeTruthy();
    const markBtns = screen.getAllByRole('button', { name: /Mark as Read/i });
    fireEvent.click(markBtns[0]);
    expect(markReadMock).toHaveBeenCalledWith('owner-urgent-1');
  });
});

describe('Batch 2: Shared Updater State Across Floating Toast & NotificationsDropdown', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('keeps active update pinned in NotificationsDropdown after floating toast dismissal and wires all actions', async () => {
    const updater = makeUpdaterHarness();
    window.electronAPI = {
      updater: updater.api,
      license: {
        getAdminMessages: vi.fn().mockResolvedValue({ messages: [], readIds: [], dismissedBannerIds: [] }),
        markAdminMessageRead: vi.fn().mockResolvedValue({}),
        dismissAdminBanner: vi.fn().mockResolvedValue({}),
        onMessagesUpdated: vi.fn().mockReturnValue(() => {}),
      },
    };

    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ user: { id: 1, role: 'owner', fullName: 'Owner' }, logout: vi.fn() }}>
          <UpdaterProvider>
            <AdminMessagesProvider>
              <UpdateNotification />
              <TopNav />
            </AdminMessagesProvider>
          </UpdaterProvider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    // Emit update-available
    act(() => {
      updater.emitAvailable({ version: '1.0.1' });
    });

    expect(screen.getByTestId('update-toast')).toBeTruthy();
    expect(screen.getByTestId('bell-badge')).toBeTruthy();

    // Dismiss floating toast -> toast disappears, bell badge remains, dropdown still has Download Update
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss update toast' }));
    expect(screen.queryByTestId('update-toast')).toBeNull();
    expect(screen.getByTestId('bell-badge')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'System Notices and Updates' }));
    expect(screen.getByTestId('dropdown-update-card')).toBeTruthy();
    expect(screen.getByText('WATAR v1.0.1 available')).toBeTruthy();

    // Click Download Update -> invokes updaterApi.download and enters downloading state
    fireEvent.click(screen.getByRole('button', { name: /Download Update/i }));
    expect(updater.api.download).toHaveBeenCalledTimes(1);

    // Emit download progress
    act(() => {
      updater.emitProgress({ percent: 64.2 });
    });
    expect(screen.getByText('Downloading v1.0.1... 64%')).toBeTruthy();

    // Emit error -> shows Retry Download button
    act(() => {
      updater.emitError('Network dropped');
    });
    expect(screen.getByText('Network dropped')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Retry Download/i }));
    expect(updater.api.download).toHaveBeenCalledTimes(2);

    // Emit update-downloaded -> shows Restart & Install Now wired to quitAndInstall
    act(() => {
      updater.emitDownloaded({ version: '1.0.1' });
    });
    const installBtn = screen.getByRole('button', { name: /Restart & Install Now/i });
    fireEvent.click(installBtn);
    expect(updater.api.quitAndInstall).toHaveBeenCalledTimes(1);
  });
});
