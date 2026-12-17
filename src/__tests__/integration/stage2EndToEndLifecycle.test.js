import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { createRequire } from 'module';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

const require = createRequire(import.meta.url);
const AdmZip = require('adm-zip');
const { EVENTS } = require('../../../electron/core/events');
const events = require('../../../electron/core/events');
const { createVaultStorage } = require('../../../electron/licensing/vaultStorage');
const { verifyLeaseToken } = require('../../../electron/licensing/tokenVerifier');
const { createMonotonicClock } = require('../../../electron/licensing/monotonicClock');
const licenseEvaluator = require('../../../electron/licensing/licenseEvaluator');
const { createLicenseApiClient } = require('../../../electron/licensing/licenseApiClient');
const { createLicenseService } = require('../../../electron/licensing/licenseService');
const { createOwnerSecurityOtpService } = require('../../../electron/services/auth/ownerSecurityOtp.service');
const { createTelegramConfigService } = require('../../../electron/services/backup/telegramConfig.service');
const { createZipBackupService } = require('../../../electron/services/backup/zipBackup.service');
const { buildReceiptHtml } = require('../../../electron/printing/receiptTemplate');
const { POWERED_BY_LABEL } = require('../../../electron/printing/brandingProvider');

const MS_PER_DAY = 86_400_000;

function generateEd25519Keypair() {
  return crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  });
}

function signLeasePayload(payload, privateKeyPem) {
  const b64Payload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.sign(null, Buffer.from(b64Payload, 'utf8'), privateKeyPem).toString('base64url');
  return `${b64Payload}.${sig}`;
}

function createFakeSafeStorage() {
  return {
    isEncryptionAvailable: () => true,
    encryptString: (plain) => Buffer.from(`dpapi:${plain}`, 'utf8'),
    decryptString: (buf) => {
      const s = buf.toString('utf8');
      if (!s.startsWith('dpapi:')) throw new Error('DPAPI decrypt failure');
      return s.slice(6);
    }
  };
}

function createFakeRegistry() {
  const store = new Map();
  return {
    readValue: async (k, v) => store.get(`${k}::${v}`) ?? null,
    writeValue: async (k, v, data) => { store.set(`${k}::${v}`, String(data)); },
    deleteValue: async (k, v) => { store.delete(`${k}::${v}`); }
  };
}

function createSimulatedCloudServer({ privateKey, serverClockMsRef }) {
  const gymId = '11111111-1111-4111-8111-111111111111';
  const account = { email: 'owner@watar.test', password: 'StrongPassword1!' };
  const maxTransfers = 2;
  const license = {
    status: 'active',
    plan_type: 'quarterly',
    subscription_ends_at: new Date(serverClockMsRef.value + 30 * MS_PER_DAY).toISOString(),
    grace_period_days: 7,
    telegram_chat_id: null
  };
  let activeSession = null;
  const transferTimestamps = [];
  const strikeReports = [];
  const heartbeatLog = [];
  let offline = false;

  const recentTransferCount = (nowMs) =>
    transferTimestamps.filter((ts) => nowMs - ts <= 30 * MS_PER_DAY).length;

  const issueToken = (session) => {
    const nowMs = serverClockMsRef.value;
    const payload = {
      ver: 1,
      gym_id: gymId,
      session_id: session.session_id,
      installation_id: session.installation_id,
      status: license.status,
      plan_type: license.plan_type,
      subscription_ends_at: license.subscription_ends_at,
      grace_period_days: license.grace_period_days,
      lease_ends_at: new Date(nowMs + 14 * MS_PER_DAY).toISOString(),
      server_utc: new Date(nowMs).toISOString(),
      iat: Math.floor(nowMs / 1000)
    };
    return signLeasePayload(payload, privateKey);
  };

  const jsonRes = (status, body) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body
  });

  const fetchImpl = async (url, init = {}) => {
    if (offline) {
      throw new Error('ECONNREFUSED offline simulation');
    }
    const body = init.body ? JSON.parse(init.body) : {};
    const nowMs = serverClockMsRef.value;

    if (url.endsWith('/functions/v1/license-activate')) {
      if (body.email !== account.email || body.password !== account.password) {
        return jsonRes(401, { success: false, code: 'INVALID_CREDENTIALS', error: 'Invalid credentials' });
      }
      if (body.telegram_chat_id !== undefined && body.telegram_chat_id !== null) {
        license.telegram_chat_id = body.telegram_chat_id;
      }

      if (activeSession && activeSession.installation_id !== body.installation_id) {
        const used = recentTransferCount(nowMs);
        const remaining = Math.max(0, maxTransfers - used);
        if (!body.confirm_transfer) {
          return jsonRes(409, {
            success: false,
            code: 'TRANSFER_REQUIRED',
            active_device_label: activeSession.device_label,
            last_heartbeat_at: activeSession.last_heartbeat_at,
            transfers_used: used,
            max_transfers: maxTransfers,
            remaining_transfers: remaining
          });
        }
        if (used >= maxTransfers) {
          return jsonRes(429, {
            success: false,
            code: 'TRANSFER_LIMIT_REACHED',
            transfers_used: used,
            max_transfers: maxTransfers,
            remaining_transfers: 0,
            error: 'Monthly self-transfer cap reached (2/2)'
          });
        }
        transferTimestamps.push(nowMs);
      }

      const transferred = Boolean(activeSession && activeSession.installation_id !== body.installation_id);
      activeSession = {
        session_id: crypto.randomUUID(),
        installation_id: body.installation_id,
        device_label: body.device_label || 'Gym-PC',
        last_heartbeat_at: new Date(nowMs).toISOString()
      };
      const usedAfter = recentTransferCount(nowMs);
      return jsonRes(200, {
        success: true,
        transferred,
        remaining_transfers: Math.max(0, maxTransfers - usedAfter),
        max_transfers: maxTransfers,
        token: issueToken(activeSession)
      });
    }

    if (url.endsWith('/functions/v1/license-heartbeat')) {
      heartbeatLog.push(body);
      if (
        !activeSession ||
        activeSession.session_id !== body.session_id ||
        activeSession.installation_id !== body.installation_id
      ) {
        return jsonRes(401, { success: false, code: 'SESSION_REVOKED', error: 'Session revoked by transfer' });
      }
      activeSession.last_heartbeat_at = new Date(nowMs).toISOString();
      if (body.telegram_chat_id !== undefined) {
        license.telegram_chat_id = body.telegram_chat_id;
      }
      return jsonRes(200, { success: true, token: issueToken(activeSession) });
    }

    if (url.endsWith('/functions/v1/license-report-strike')) {
      strikeReports.push(body);
      return jsonRes(200, { success: true, recorded: true });
    }

    return jsonRes(404, { success: false, code: 'NOT_FOUND' });
  };

  return {
    account,
    license,
    strikeReports,
    heartbeatLog,
    fetchImpl,
    setOffline: (val) => { offline = Boolean(val); }
  };
}

function buildDesktopClient({
  publicKey,
  cloud,
  registryAdapter = createFakeRegistry(),
  safeStorage = createFakeSafeStorage(),
  osNowRef,
  hrNowRef,
  repos = {},
  deviceLabel = 'DESKTOP-PC'
}) {
  const vaultStorage = createVaultStorage({ safeStorageAdapter: safeStorage, registryAdapter });
  const monotonicClock = createMonotonicClock({
    vaultStorage,
    nowFn: () => osNowRef.value,
    hrtimeFn: () => hrNowRef.value
  });
  const apiClient = createLicenseApiClient({
    supabaseUrl: 'https://cloud.watar.test',
    supabaseAnonKey: 'anon-test-key',
    fetchImpl: cloud.fetchImpl
  });
  const tokenVerifier = {
    verifyLeaseToken: (token, installId) => verifyLeaseToken(token, installId, { publicKey })
  };

  const service = createLicenseService({
    vaultStorage,
    tokenVerifier,
    monotonicClock,
    licenseEvaluator,
    apiClient,
    repos,
    getAppVersion: () => '1.0.0',
    deviceLabelProvider: () => deviceLabel,
    clockIntervalMs: 0,
    heartbeatIntervalMs: 0
  });

  return { service, vaultStorage, monotonicClock, registryAdapter, safeStorage };
}

describe('Phase S2.5 End-to-End Commercial Lifecycle Verification', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'watar-e2e-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('1. Fresh install -> activation -> offline boot with zero network calls', async () => {
    const { publicKey, privateKey } = generateEd25519Keypair();
    const clockRef = { value: Date.parse('2026-11-01T10:00:00Z') };
    const hrRef = { value: 1_000_000_000n };
    const cloud = createSimulatedCloudServer({ privateKey, serverClockMsRef: clockRef });
    const registry = createFakeRegistry();
    const safeStorage = createFakeSafeStorage();

    // Cold unlicensed boot
    const pc1 = buildDesktopClient({ publicKey, cloud, registryAdapter: registry, safeStorage, osNowRef: clockRef, hrNowRef: hrRef, deviceLabel: 'PC-1' });
    const initial = await pc1.service.initialize({ runStartupHeartbeat: false, startSchedulers: false });
    expect(initial.state).toBe('NO_LICENSE');
    expect(initial.allowAppAccess).toBe(false);

    // Activate online -> stores DPAPI vault in Registry
    const actRes = await pc1.service.activate({ email: cloud.account.email, password: cloud.account.password });
    expect(actRes.success).toBe(true);
    expect(actRes.status.state).toBe('ACTIVE');
    expect(actRes.status.allowAppAccess).toBe(true);

    // Simulated restart 2 days later in strict Airplane mode
    clockRef.value += 2 * MS_PER_DAY;
    hrRef.value += BigInt(2 * MS_PER_DAY) * 1_000_000n;
    cloud.setOffline(true);
    const heartbeatCountBefore = cloud.heartbeatLog.length;

    const pc1Restart = buildDesktopClient({ publicKey, cloud, registryAdapter: registry, safeStorage, osNowRef: clockRef, hrNowRef: hrRef, deviceLabel: 'PC-1' });
    const offlineStatus = await pc1Restart.service.initialize({ runStartupHeartbeat: false, startSchedulers: false });
    expect(offlineStatus.state).toBe('ACTIVE');
    expect(offlineStatus.allowAppAccess).toBe(true);
    expect(cloud.heartbeatLog.length).toBe(heartbeatCountBefore);
  });

  it('2. Enforces single-PC session lock, revokes old PC, and caps self-transfers at 2 per 30 days', async () => {
    const { publicKey, privateKey } = generateEd25519Keypair();
    const clockRef = { value: Date.parse('2026-11-01T10:00:00Z') };
    const hrRef = { value: 1_000_000_000n };
    const cloud = createSimulatedCloudServer({ privateKey, serverClockMsRef: clockRef });

    const pc1 = buildDesktopClient({ publicKey, cloud, osNowRef: clockRef, hrNowRef: hrRef, deviceLabel: 'Reception-PC-1' });
    await pc1.service.activate({ email: cloud.account.email, password: cloud.account.password });

    const pc2 = buildDesktopClient({ publicKey, cloud, osNowRef: clockRef, hrNowRef: hrRef, deviceLabel: 'Reception-PC-2' });
    const transferPrompt = await pc2.service.activate({ email: cloud.account.email, password: cloud.account.password });
    expect(transferPrompt.success).toBe(false);
    expect(transferPrompt.code).toBe('TRANSFER_REQUIRED');
    expect(transferPrompt.remainingTransfers).toBe(2);

    // Transfer #1
    const pc2Ok = await pc2.service.activate({ email: cloud.account.email, password: cloud.account.password, confirmTransfer: true });
    expect(pc2Ok.success).toBe(true);
    expect(pc2Ok.transferred).toBe(true);
    expect(pc2Ok.remainingTransfers).toBe(1);

    // Old PC #1 revoked immediately on next heartbeat
    const pc1Beat = await pc1.service.heartbeat();
    expect(pc1Beat.revoked).toBe(true);
    expect(pc1Beat.code).toBe('SESSION_REVOKED');
    expect((await pc1.service.getStatus()).state).toBe('NO_LICENSE');

    // Transfer #2 (PC #3)
    const pc3 = buildDesktopClient({ publicKey, cloud, osNowRef: clockRef, hrNowRef: hrRef, deviceLabel: 'Owner-Laptop' });
    const pc3Ok = await pc3.service.activate({ email: cloud.account.email, password: cloud.account.password, confirmTransfer: true });
    expect(pc3Ok.success).toBe(true);
    expect(pc3Ok.remainingTransfers).toBe(0);

    // Transfer #3 within 30 days blocked
    const pc4 = buildDesktopClient({ publicKey, cloud, osNowRef: clockRef, hrNowRef: hrRef, deviceLabel: 'Extra-PC' });
    const capped = await pc4.service.activate({ email: cloud.account.email, password: cloud.account.password, confirmTransfer: true });
    expect(capped.success).toBe(false);
    expect(capped.code).toBe('TRANSFER_LIMIT_REACHED');
  });

  it('3. Transitions ACTIVE -> EXPIRING_SOON -> dynamic GRACE_PERIOD -> EXPIRED/FROZEN/SUSPENDED while ZIP backup export stays unlocked', async () => {
    const { publicKey, privateKey } = generateEd25519Keypair();
    const clockRef = { value: Date.parse('2026-11-01T10:00:00Z') };
    const hrRef = { value: 1_000_000_000n };
    const cloud = createSimulatedCloudServer({ privateKey, serverClockMsRef: clockRef });
    cloud.license.subscription_ends_at = new Date(clockRef.value + 10 * MS_PER_DAY).toISOString();
    cloud.license.grace_period_days = 7;

    const pc = buildDesktopClient({ publicKey, cloud, osNowRef: clockRef, hrNowRef: hrRef });
    await pc.service.activate({ email: cloud.account.email, password: cloud.account.password });
    expect((await pc.service.getStatus('owner')).state).toBe('ACTIVE');
    expect(await pc.service.getOwnerBanner('owner')).toBeNull();

    // Advance +7d -> 3 days left -> EXPIRING_SOON (Owner only!)
    clockRef.value += 7 * MS_PER_DAY;
    hrRef.value += BigInt(7 * MS_PER_DAY) * 1_000_000n;
    await pc.service.heartbeat();
    expect((await pc.service.getStatus('owner')).state).toBe('EXPIRING_SOON');
    const ownerBanner = await pc.service.getOwnerBanner('owner');
    expect(ownerBanner.type).toBe('expiring_soon');
    expect(await pc.service.getOwnerBanner('reception')).toBeNull();

    // Advance +4d -> 1 day past expiry -> GRACE_PERIOD (7d dynamic)
    clockRef.value += 4 * MS_PER_DAY;
    hrRef.value += BigInt(4 * MS_PER_DAY) * 1_000_000n;
    await pc.service.heartbeat();
    const graceStatus = await pc.service.getStatus('owner');
    expect(graceStatus.state).toBe('GRACE_PERIOD');
    expect(graceStatus.graceDaysTotal).toBe(7);
    expect((await pc.service.getOwnerBanner('owner')).type).toBe('grace_period');
    expect(await pc.service.getOwnerBanner('reception')).toBeNull();

    // Advance +7d -> EXPIRED -> locked, yet ZIP Backup still exports
    clockRef.value += 7 * MS_PER_DAY;
    hrRef.value += BigInt(7 * MS_PER_DAY) * 1_000_000n;
    await pc.service.heartbeat();
    const expiredStatus = await pc.service.getStatus('owner');
    expect(expiredStatus.state).toBe('EXPIRED');
    expect(expiredStatus.allowAppAccess).toBe(false);
    expect(expiredStatus.allowBackupExport).toBe(true);

    // FROZEN and SUSPENDED also lock app but allow backup export
    cloud.license.status = 'frozen';
    await pc.service.heartbeat();
    expect((await pc.service.getStatus('owner')).state).toBe('FROZEN');
    expect((await pc.service.getStatus('owner')).allowBackupExport).toBe(true);

    cloud.license.status = 'suspended';
    await pc.service.heartbeat();
    expect((await pc.service.getStatus('owner')).state).toBe('SUSPENDED');
    expect((await pc.service.getStatus('owner')).allowBackupExport).toBe(true);

    fs.writeFileSync(path.join(tempDir, 'watar.db'), 'sqlite-recovery-data');
    const zipPath = path.join(tempDir, 'emergency-recovery.zip');
    const zipSvc = createZipBackupService({ userDataDir: tempDir });
    const zipRes = await zipSvc.createBackupArchive(zipPath);
    expect(zipRes.success).toBe(true);
    expect(new AdmZip(zipPath).getEntries().some((e) => e.entryName === 'watar.db')).toBe(true);
  });

  it('4. Detects repeated 23h clock rollbacks, triggers CLOCK_TAMPERED, reports strike, and recovers cleanly on sync', async () => {
    const { publicKey, privateKey } = generateEd25519Keypair();
    const osNowRef = { value: Date.parse('2026-11-05T12:00:00Z') };
    const hrNowRef = { value: 5_000_000_000n };
    const cloud = createSimulatedCloudServer({ privateKey, serverClockMsRef: { value: osNowRef.value } });
    const registry = createFakeRegistry();
    const safeStorage = createFakeSafeStorage();

    const pc1 = buildDesktopClient({ publicKey, cloud, registryAdapter: registry, safeStorage, osNowRef, hrNowRef });
    await pc1.service.activate({ email: cloud.account.email, password: cloud.account.password });

    // Offline 23h rollback #1 and #2 -> 2-strike CLOCK_TAMPERED
    cloud.setOffline(true);
    osNowRef.value -= 23 * 3600 * 1000;
    const bootStrike1 = buildDesktopClient({ publicKey, cloud, registryAdapter: registry, safeStorage, osNowRef, hrNowRef });
    const bootStatus1 = await bootStrike1.service.initialize({ runStartupHeartbeat: false, startSchedulers: false });
    expect(bootStatus1.rollbackStrikes).toBe(1);
    expect(bootStatus1.allowAppAccess).toBe(true);

    osNowRef.value -= 23 * 3600 * 1000;
    const bootStrike2 = buildDesktopClient({ publicKey, cloud, registryAdapter: registry, safeStorage, osNowRef, hrNowRef });
    const tamperedStatus = await bootStrike2.service.initialize({ runStartupHeartbeat: false, startSchedulers: false });
    expect(tamperedStatus.state).toBe('CLOCK_TAMPERED');
    expect(tamperedStatus.allowAppAccess).toBe(false);
    expect(tamperedStatus.allowBackupExport).toBe(true);

    // Reconnect online -> reports strike & recovers via server UTC alignment
    cloud.setOffline(false);
    osNowRef.value = Date.parse('2026-11-05T12:05:00Z');
    const hbRes = await bootStrike2.service.heartbeat();
    expect(cloud.strikeReports.length).toBe(1);
    expect(hbRes.ok).toBe(true);
    expect(hbRes.status.state).toBe('ACTIVE');
    expect(hbRes.status.allowAppAccess).toBe(true);
  });

  it('5. Syncs Telegram link/unlink to license heartbeats & renders 80mm, 58mm, A5, and dual-copy A4 receipts', async () => {
    const { publicKey, privateKey } = generateEd25519Keypair();
    const clockRef = { value: Date.parse('2026-11-01T10:00:00Z') };
    const hrRef = { value: 1_000_000_000n };
    const cloud = createSimulatedCloudServer({ privateKey, serverClockMsRef: clockRef });

    const tgStore = {
      telegram_chat_id: '',
      telegram_verified: '0',
      telegram_backup_enabled: '0',
      telegram_pending_sync: '0'
    };
    const repos = {
      backupData: {
        getTelegramSettings: () => ({ ...tgStore }),
        setSetting: (k, v) => { tgStore[k] = String(v); },
        disconnectTelegram: () => {
          tgStore.telegram_chat_id = '';
          tgStore.telegram_verified = '0';
          tgStore.telegram_backup_enabled = '0';
        }
      }
    };

    const pc = buildDesktopClient({ publicKey, cloud, osNowRef: clockRef, hrNowRef: hrRef, repos });
    await pc.service.activate({ email: cloud.account.email, password: cloud.account.password });

    const listener = (p) => { void pc.service.syncTelegramChatId(p?.chatId ?? null); };
    events.on(EVENTS.TELEGRAM_LINK_CHANGED, listener);

    try {
      let lastDisconnectOtp = '';
      const otpService = createOwnerSecurityOtpService({
        repos,
        randomInt: () => 445566,
        telegramClient: {
          sendMessage: async ({ text } = {}) => {
            const m = String(text || '').match(/\*(\d{6})\*/);
            if (m) lastDisconnectOtp = m[1];
            return { success: true };
          }
        }
      });
      const tgSvc = createTelegramConfigService({
        repos,
        events,
        ownerSecurityOtpService: otpService,
        telegramClient: { sendMessage: async () => ({ success: true }) }
      });

      await tgSvc.sendVerificationCode('777888999');
      await tgSvc.confirmVerificationCode(tgSvc.getPendingVerification().code);
      await new Promise((r) => setTimeout(r, 20));
      expect(cloud.license.telegram_chat_id).toBe('777888999');

      await tgSvc.requestTelegramDisconnectOtp();
      await tgSvc.confirmTelegramDisconnect({ otpCode: lastDisconnectOtp });
      await new Promise((r) => setTimeout(r, 20));
      expect(cloud.license.telegram_chat_id).toBeNull();
    } finally {
      events.off(EVENTS.TELEGRAM_LINK_CHANGED, listener);
    }

    const receiptPayload = { payment_id: '90', client_name: 'Youssef', package_name: 'Quarterly', amount: 1500 };
    for (const paperSize of ['80mm', '58mm', 'A5', 'A4']) {
      const html = buildReceiptHtml('', receiptPayload, 'data:image/png;base64,AAA=', {
        gymName: 'Olympia Fitness',
        gymContact: '01011223344',
        paperSize
      });
      expect(html).toContain('Olympia Fitness');
      expect(html).toContain('Powered by WATAR');
      expect(html).toContain(POWERED_BY_LABEL);
      if (paperSize === 'A4') {
        expect(html).toContain('Member Copy');
        expect(html).toContain('Gym Archive Copy');
      }
    }
  });
});
