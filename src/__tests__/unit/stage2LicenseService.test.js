import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const nodeCrypto = require('crypto');

const { createVaultStorage } = require('../../../electron/licensing/vaultStorage');
const tokenVerifierBase = require('../../../electron/licensing/tokenVerifier');
const { createMonotonicClock } = require('../../../electron/licensing/monotonicClock');
const licenseEvaluator = require('../../../electron/licensing/licenseEvaluator');
const { createLicenseApiClient } = require('../../../electron/licensing/licenseApiClient');
const { createLicenseService, queryLatestDbTimestampUtc } = require('../../../electron/licensing/licenseService');
const { createTelegramConfigService } = require('../../../electron/services/backup/telegramConfig.service');
const events = require('../../../electron/core/events');

const MS_PER_DAY = 86_400_000;
const MS_PER_HOUR = 3_600_000;

async function signLikeEdgeFunction(payload, privateKeyPkcs8Der) {
  const key = await globalThis.crypto.subtle.importKey(
    'pkcs8',
    privateKeyPkcs8Der,
    { name: 'Ed25519' },
    false,
    ['sign'],
  );
  const payloadB64u = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigBuf = await globalThis.crypto.subtle.sign('Ed25519', key, Buffer.from(payloadB64u, 'utf8'));
  const sigB64u = Buffer.from(sigBuf).toString('base64url');
  return `${payloadB64u}.${sigB64u}`;
}

function makeTestKeyPair() {
  const { publicKey, privateKey } = nodeCrypto.generateKeyPairSync('ed25519');
  return {
    privateDer: privateKey.export({ type: 'pkcs8', format: 'der' }),
    publicPem: publicKey.export({ type: 'spki', format: 'pem' }).trim(),
  };
}

function makeMockRegistry() {
  const store = new Map();
  return {
    store,
    async readValue(keyPath, valueName) {
      return store.get(`${keyPath}::${valueName}`) ?? null;
    },
    async writeValue(keyPath, valueName, data) {
      store.set(`${keyPath}::${valueName}`, String(data));
    },
    async clearValue(keyPath, valueName) {
      store.delete(`${keyPath}::${valueName}`);
    },
  };
}

function makeMockSafeStorage() {
  const prefix = 'DPAPI_MOCK:';
  return {
    isEncryptionAvailable: () => true,
    encryptString: (plain) => Buffer.from(prefix + Buffer.from(plain, 'utf8').toString('base64'), 'utf8'),
    decryptString: (buf) => {
      const s = Buffer.from(buf).toString('utf8');
      if (!s.startsWith(prefix)) throw new Error('Bad cipher');
      return Buffer.from(s.slice(prefix.length), 'base64').toString('utf8');
    },
  };
}

function makeLeasePayload(installationId, serverIso, overrides = {}) {
  const nowMs = Date.parse(serverIso);
  return {
    ver: 1,
    gym_id: '11111111-1111-4111-8111-111111111111',
    session_id: '22222222-2222-4222-8222-222222222222',
    installation_id: installationId,
    status: 'active',
    plan_type: 'monthly',
    subscription_ends_at: new Date(nowMs + 30 * MS_PER_DAY).toISOString(),
    grace_period_days: 3,
    lease_ends_at: new Date(nowMs + 14 * MS_PER_DAY).toISOString(),
    server_utc: serverIso,
    iat: Math.floor(nowMs / 1000),
    ...overrides,
  };
}

function buildTestHarness({ keys, osNowRef, hrNowRef, fetchImpl, db, repos }) {
  const registryAdapter = makeMockRegistry();
  const safeStorageAdapter = makeMockSafeStorage();
  const vaultStorage = createVaultStorage({ registryAdapter, safeStorageAdapter });
  const tokenVerifier = {
    verifyLeaseToken: (token, localId) => tokenVerifierBase.verifyLeaseToken(token, localId, { publicKey: keys.publicPem }),
  };
  const monotonicClock = createMonotonicClock({
    vaultStorage,
    nowFn: () => osNowRef.value,
    hrtimeFn: () => hrNowRef.value,
  });
  const apiClient = createLicenseApiClient({
    supabaseUrl: 'https://test-project.supabase.co',
    supabaseAnonKey: 'test-anon-key',
    fetchImpl,
  });
  const service = createLicenseService({
    vaultStorage,
    tokenVerifier,
    monotonicClock,
    licenseEvaluator,
    apiClient,
    db,
    repos,
    getAppVersion: () => '1.0.0',
    deviceLabelProvider: () => 'Test-Reception-PC',
    clockIntervalMs: 0,
    heartbeatIntervalMs: 0,
  });
  return { service, vaultStorage, monotonicClock, tokenVerifier, apiClient, registryAdapter };
}

describe('Phase S2.3: LicenseApiClient & LicenseService Integration', () => {
  it('activates license, forwards verified telegram_chat_id, persists vault, and aligns monotonic clock', async () => {
    const keys = makeTestKeyPair();
    const tServer = '2026-12-01T12:00:00.000Z';
    const osNowRef = { value: Date.parse(tServer) - 10 * 60_000 }; // 10 min slow PC clock
    const hrNowRef = { value: 1000n };
    const fetchCalls = [];

    const fetchImpl = async (url, init) => {
      const body = JSON.parse(init.body);
      fetchCalls.push({ url, body });
      const payload = makeLeasePayload(body.installation_id, tServer);
      const token = await signLikeEdgeFunction(payload, keys.privateDer);
      return new Response(JSON.stringify({
        success: true,
        token,
        lease: payload,
        transferred: false,
        remaining_transfers: 2,
      }), { status: 200 });
    };

    const repos = {
      backupData: {
        getTelegramSettings: () => ({
          telegram_verified: '1',
          telegram_chat_id: '777888999',
        }),
      },
    };

    const { service, vaultStorage, monotonicClock } = buildTestHarness({
      keys, osNowRef, hrNowRef, fetchImpl, repos,
    });

    const initialStatus = await service.initialize({ runStartupHeartbeat: false, startSchedulers: false });
    expect(initialStatus.state).toBe('NO_LICENSE');
    expect(initialStatus.allowAppAccess).toBe(false);
    expect(initialStatus.allowBackupExport).toBe(true);

    const actRes = await service.activate({
      email: 'owner@alphagym.com',
      password: 'Password123!',
    });

    expect(actRes.success).toBe(true);
    expect(actRes.status.state).toBe('ACTIVE');
    expect(actRes.status.allowAppAccess).toBe(true);
    expect(fetchCalls).toHaveLength(1);
    expect(fetchCalls[0].url).toBe('https://test-project.supabase.co/functions/v1/license-activate');
    expect(fetchCalls[0].body.telegram_chat_id).toBe('777888999');
    expect(fetchCalls[0].body.device_label).toBe('Test-Reception-PC');

    const storedVault = (await vaultStorage.readVault()).vault;
    expect(storedVault.lease_token).toBeTruthy();
    expect(monotonicClock.nowIso()).toBe(tServer);
  });

  it('handles TRANSFER_REQUIRED -> confirmTransfer -> TRANSFER_LIMIT_REACHED', async () => {
    const keys = makeTestKeyPair();
    const tServer = '2026-12-01T14:00:00.000Z';
    const osNowRef = { value: Date.parse(tServer) };
    const hrNowRef = { value: 0n };
    let mode = 'need_transfer';

    const fetchImpl = async (_url, init) => {
      const body = JSON.parse(init.body);
      if (mode === 'need_transfer' && !body.confirm_transfer) {
        return new Response(JSON.stringify({
          success: false,
          code: 'TRANSFER_REQUIRED',
          active_device_label: 'FrontDesk-PC-1',
          last_heartbeat_at: '2026-12-01T13:50:00.000Z',
          transfers_used: 1,
          max_transfers: 2,
          remaining_transfers: 1,
          error: 'This license is active on another PC.',
        }), { status: 409 });
      }
      if (mode === 'limit_reached') {
        return new Response(JSON.stringify({
          success: false,
          code: 'TRANSFER_LIMIT_REACHED',
          transfers_used: 2,
          max_transfers: 2,
          remaining_transfers: 0,
          error: 'Monthly transfer limit reached.',
        }), { status: 403 });
      }
      const token = await signLikeEdgeFunction(makeLeasePayload(body.installation_id, tServer), keys.privateDer);
      return new Response(JSON.stringify({
        success: true,
        token,
        transferred: true,
        remaining_transfers: 0,
        max_transfers: 2,
      }), { status: 200 });
    };

    const { service } = buildTestHarness({ keys, osNowRef, hrNowRef, fetchImpl });

    const r1 = await service.activate({ email: 'a@b.com', password: 'secret' });
    expect(r1.success).toBe(false);
    expect(r1.code).toBe('TRANSFER_REQUIRED');
    expect(r1.activeDeviceLabel).toBe('FrontDesk-PC-1');
    expect(r1.remainingTransfers).toBe(1);

    const r2 = await service.activate({ email: 'a@b.com', password: 'secret', confirmTransfer: true });
    expect(r2.success).toBe(true);
    expect(r2.transferred).toBe(true);
    expect(r2.remainingTransfers).toBe(0);
    expect(r2.status.state).toBe('ACTIVE');

    mode = 'limit_reached';
    const r3 = await service.activate({ email: 'a@b.com', password: 'secret', confirmTransfer: true });
    expect(r3.success).toBe(false);
    expect(r3.code).toBe('TRANSFER_LIMIT_REACHED');
  });

  it('boots offline cleanly with valid 14-day lease and zero network requests', async () => {
    const keys = makeTestKeyPair();
    const tServer = '2026-12-01T10:00:00.000Z';
    const osNowRef = { value: Date.parse(tServer) };
    const hrNowRef = { value: 0n };
    let netCalls = 0;

    const onlineFetch = async (_u, init) => {
      netCalls++;
      const b = JSON.parse(init.body);
      const tok = await signLikeEdgeFunction(makeLeasePayload(b.installation_id, tServer), keys.privateDer);
      return new Response(JSON.stringify({ success: true, token: tok }), { status: 200 });
    };

    // Simulate Day 1 online activation
    const first = buildTestHarness({ keys, osNowRef, hrNowRef, fetchImpl: onlineFetch });
    await first.service.activate({ email: 'owner@gym.com', password: 'pw' });
    expect(netCalls).toBe(1);

    // Day 5 offline restart sharing same encrypted Registry store
    netCalls = 0;
    osNowRef.value += 5 * MS_PER_DAY;
    const offlineFetch = async () => {
      netCalls++;
      throw Object.assign(new Error('getaddrinfo ENOTFOUND test.supabase.co'), { code: 'ENOTFOUND' });
    };

    const tokenVerifier = {
      verifyLeaseToken: (token, localId) => tokenVerifierBase.verifyLeaseToken(token, localId, { publicKey: keys.publicPem }),
    };
    const vault2 = createVaultStorage({
      registryAdapter: first.registryAdapter,
      safeStorageAdapter: makeMockSafeStorage(),
    });
    const clock2 = createMonotonicClock({ vaultStorage: vault2, nowFn: () => osNowRef.value, hrtimeFn: () => 500n });
    const offlineService = createLicenseService({
      vaultStorage: vault2,
      tokenVerifier,
      monotonicClock: clock2,
      licenseEvaluator,
      apiClient: createLicenseApiClient({ supabaseUrl: 'https://test-project.supabase.co', fetchImpl: offlineFetch }),
      clockIntervalMs: 0,
      heartbeatIntervalMs: 0,
    });

    const st = await offlineService.initialize({ runStartupHeartbeat: false, startSchedulers: false });
    expect(st.state).toBe('ACTIVE');
    expect(st.allowAppAccess).toBe(true);
    expect(netCalls).toBe(0);

    // Manual heartbeat while offline fails gracefully without throwing or revoking lease
    const hbOffline = await offlineService.heartbeat();
    expect(hbOffline.ok).toBe(false);
    expect(hbOffline.offline).toBe(true);
    expect(hbOffline.status.state).toBe('ACTIVE');
  });

  it('applies remote frozen/suspended/expiring status on heartbeat and locks on SESSION_REVOKED', async () => {
    const keys = makeTestKeyPair();
    const t0 = '2026-12-01T10:00:00.000Z';
    const osNowRef = { value: Date.parse(t0) };
    const hrNowRef = { value: 0n };
    let nextRemoteStatus = 'active';
    let subEndsOverride = new Date(Date.parse(t0) + 30 * MS_PER_DAY).toISOString();
    let revokeSession = false;

    const fetchImpl = async (url, init) => {
      const body = JSON.parse(init.body);
      if (revokeSession && url.endsWith('/license-heartbeat')) {
        return new Response(JSON.stringify({
          success: false,
          code: 'SESSION_REVOKED',
          error: 'Session was unlinked by admin or transferred.',
        }), { status: 403 });
      }
      const payload = makeLeasePayload(body.installation_id, t0, {
        status: nextRemoteStatus,
        subscription_ends_at: subEndsOverride,
      });
      const token = await signLikeEdgeFunction(payload, keys.privateDer);
      return new Response(JSON.stringify({ success: true, token }), { status: 200 });
    };

    const { service } = buildTestHarness({ keys, osNowRef, hrNowRef, fetchImpl });
    const statusEvents = [];
    service.onStatusChange((s) => statusEvents.push(s.state));

    await service.activate({ email: 'a@b.com', password: 'pw' });

    // 1. Admin freezes gym remotely
    nextRemoteStatus = 'frozen';
    const hbFrozen = await service.heartbeat();
    expect(hbFrozen.ok).toBe(true);
    expect(hbFrozen.status.state).toBe('FROZEN');
    expect(hbFrozen.status.allowAppAccess).toBe(false);
    expect(hbFrozen.status.allowBackupExport).toBe(true);

    // 2. Admin suspends gym remotely
    nextRemoteStatus = 'suspended';
    const hbSuspended = await service.heartbeat();
    expect(hbSuspended.status.state).toBe('SUSPENDED');
    expect(hbSuspended.status.allowAppAccess).toBe(false);

    // 3. Admin reactivates with 3 days left -> EXPIRING_SOON owner-only banner check
    nextRemoteStatus = 'active';
    subEndsOverride = new Date(Date.parse(t0) + 3 * MS_PER_DAY).toISOString();
    const hbExpiring = await service.heartbeat();
    expect(hbExpiring.status.state).toBe('EXPIRING_SOON');
    expect((await service.getOwnerBanner('owner'))?.type).toBe('expiring_soon');
    expect(await service.getOwnerBanner('reception')).toBeNull();
    expect((await service.getStatus('reception')).ownerBanner).toBeNull();

    // 4. Session revoked -> clears Vault token cleanly -> NO_LICENSE
    revokeSession = true;
    const hbRevoked = await service.heartbeat();
    expect(hbRevoked.ok).toBe(false);
    expect(hbRevoked.revoked).toBe(true);
    expect(hbRevoked.status.state).toBe('NO_LICENSE');
    expect(statusEvents).toEqual(expect.arrayContaining(['ACTIVE', 'FROZEN', 'SUSPENDED', 'EXPIRING_SOON', 'NO_LICENSE']));
  });

  it('queues clock strike offline, reports license-report-strike on reconnect, and detects SQLite backdating', async () => {
    const keys = makeTestKeyPair();
    const t0 = '2026-12-01T10:00:00.000Z';
    const osNowRef = { value: Date.parse(t0) };
    const hrNowRef = { value: 0n };
    let online = true;
    const calls = [];

    const fetchImpl = async (url, init) => {
      if (!online) throw Object.assign(new Error('Network unreachable'), { code: 'ENETUNREACH' });
      const body = JSON.parse(init.body);
      calls.push({ url, body });
      if (url.endsWith('/license-report-strike')) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      const serverIso = new Date(Date.parse(t0) + 4 * MS_PER_HOUR).toISOString();
      const token = await signLikeEdgeFunction(makeLeasePayload(body.installation_id, serverIso), keys.privateDer);
      return new Response(JSON.stringify({ success: true, token }), { status: 200 });
    };

    const { service, monotonicClock } = buildTestHarness({ keys, osNowRef, hrNowRef, fetchImpl });
    await service.activate({ email: 'a@b.com', password: 'pw' });

    // Offline 4h pass via hrtime, attacker rolls Windows clock back 2 hours (23h/day pattern)
    online = false;
    hrNowRef.value += BigInt(4 * MS_PER_HOUR) * 1_000_000n;
    osNowRef.value = Date.parse(t0) - 2 * MS_PER_HOUR;

    const stDuringRollback = await service.getStatus();
    expect(stDuringRollback.rollbackStrikes).toBe(1);
    expect(monotonicClock.getState().pending_strike_report).toBeTruthy();

    // Wait: simulate restart / 2nd rollback detection via direct tick
    hrNowRef.value += BigInt(2 * MS_PER_HOUR) * 1_000_000n;
    await monotonicClock.tick({ persist: true });
    const stTampered = await service.getStatus();
    expect(stTampered.state).toBe('CLOCK_TAMPERED');
    expect(stTampered.allowAppAccess).toBe(false);
    expect(stTampered.allowBackupExport).toBe(true);

    // Come back online and trigger heartbeat -> flushes strike report + clears tamper lock
    online = true;
    osNowRef.value = Date.parse(t0) + 4 * MS_PER_HOUR;
    calls.length = 0;
    const recovered = await service.heartbeat();
    expect(recovered.ok).toBe(true);
    expect(recovered.status.state).toBe('ACTIVE');
    expect(recovered.status.rollbackStrikes).toBe(0);
    expect(calls.map((c) => c.url.split('/').pop())).toEqual([
      'license-report-strike',
      'license-heartbeat',
    ]);

    // Test queryLatestDbTimestampUtc against SQLite mock
    const mockDb = {
      prepare(sql) {
        return {
          get() {
            if (sql.includes('checkins')) return { max_ts: '2026-12-08 09:30:00' };
            if (sql.includes('payments')) return { max_ts: '2026-12-10 15:00:00' };
            return { max_ts: '2026-12-01' };
          },
        };
      },
    };
    expect(queryLatestDbTimestampUtc(mockDb)).toBe('2026-12-10T15:00:00.000Z');
  });

  it('syncs telegram_chat_id via events bus on confirmVerificationCode and clears it on disconnectTelegram', async () => {
    const keys = makeTestKeyPair();
    const t0 = '2026-12-01T10:00:00.000Z';
    const osNowRef = { value: Date.parse(t0) };
    const hrNowRef = { value: 0n };
    const heartbeatBodies = [];

    const fetchImpl = async (url, init) => {
      const body = JSON.parse(init.body);
      if (url.endsWith('/license-heartbeat')) heartbeatBodies.push(body);
      const token = await signLikeEdgeFunction(makeLeasePayload(body.installation_id, t0), keys.privateDer);
      return new Response(JSON.stringify({ success: true, token }), { status: 200 });
    };

    const settingsStore = new Map();
    const repos = {
      backupData: {
        getTelegramSettings: () => ({
          telegram_chat_id: settingsStore.get('telegram_chat_id') || '',
          telegram_verified: settingsStore.get('telegram_verified') || '0',
          telegram_backup_enabled: settingsStore.get('telegram_backup_enabled') || '0',
        }),
        setSetting: (k, v) => settingsStore.set(k, String(v)),
      },
    };

    const { service } = buildTestHarness({ keys, osNowRef, hrNowRef, fetchImpl, repos });
    await service.activate({ email: 'a@b.com', password: 'pw' });

    const listener = (p) => {
      void service.syncTelegramChatId(p?.chatId ?? null);
    };
    events.on(events.EVENTS.TELEGRAM_LINK_CHANGED, listener);

    try {
      let capturedDisconnectCode = '';
      const tgService = createTelegramConfigService({
        repos,
        events,
        telegramClient: {
          sendMessage: async ({ text } = {}) => {
            const m = String(text || '').match(/\*(\d{6})\*/);
            if (m) capturedDisconnectCode = m[1];
            return { success: true };
          },
          sendBackupToTelegram: async () => ({ success: true }),
        },
      });

      await tgService.sendVerificationCode('555111222');
      const code = tgService.getPendingVerification().code;
      const confirmRes = await tgService.confirmVerificationCode(code);
      expect(confirmRes.success).toBe(true);

      await new Promise((r) => setTimeout(r, 20));
      expect(heartbeatBodies.length).toBeGreaterThanOrEqual(1);
      expect(heartbeatBodies[heartbeatBodies.length - 1].telegram_chat_id).toBe('555111222');

      const blocked = await tgService.disconnectTelegram();
      expect(blocked.success).toBe(false);
      expect(blocked.code).toBe('OTP_REQUIRED');

      const otpReq = await tgService.requestTelegramDisconnectOtp();
      expect(otpReq.success).toBe(true);
      await tgService.confirmTelegramDisconnect({ otpCode: capturedDisconnectCode });
      await new Promise((r) => setTimeout(r, 20));
      expect(heartbeatBodies[heartbeatBodies.length - 1].telegram_chat_id).toBeNull();
    } finally {
      events.off(events.EVENTS.TELEGRAM_LINK_CHANGED, listener);
    }
  });

  it('forbids test license service override when app.isPackaged is true', () => {
    const fs = require('fs');
    const path = require('path');
    const containerSrc = fs.readFileSync(
      path.resolve(__dirname, '../../../electron/bootstrap/container.js'),
      'utf8',
    );
    expect(containerSrc).toContain('const isPackaged = Boolean(electronMod?.app?.isPackaged);');
    expect(containerSrc).toContain('if (!isPackaged && electronMod && electronMod.__testLicenseService)');
  });
});
