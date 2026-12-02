import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const nodeCrypto = require('crypto');

const { createVaultStorage } = require('../../../electron/licensing/vaultStorage');
const { verifyLeaseToken } = require('../../../electron/licensing/tokenVerifier');
const { createMonotonicClock } = require('../../../electron/licensing/monotonicClock');
const { evaluateLicense, getOwnerBannerForRole, LICENSE_STATES } = require('../../../electron/licensing/licenseEvaluator');

const MS_PER_DAY = 86_400_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_MIN = 60_000;

function bytesToBase64Url(bytes) {
  return Buffer.from(bytes).toString('base64url');
}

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
  return `${payloadB64u}.${bytesToBase64Url(sigBuf)}`;
}

function makeTestKeyPair() {
  const { publicKey, privateKey } = nodeCrypto.generateKeyPairSync('ed25519');
  return {
    privateDer: privateKey.export({ type: 'pkcs8', format: 'der' }),
    publicPem: publicKey.export({ type: 'spki', format: 'pem' }).trim(),
    publicB64: publicKey.export({ type: 'spki', format: 'der' }).toString('base64'),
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

function makeMockSafeStorage({ failDecrypt = false } = {}) {
  const prefix = 'DPAPI_MOCK_V1:';
  return {
    isEncryptionAvailable() {
      return true;
    },
    encryptString(plainText) {
      return Buffer.from(prefix + Buffer.from(plainText, 'utf8').toString('base64'), 'utf8');
    },
    decryptString(buffer) {
      if (failDecrypt) {
        throw new Error('DPAPI decryption failed (different user/machine)');
      }
      const raw = Buffer.from(buffer).toString('utf8');
      if (!raw.startsWith(prefix)) {
        throw new Error('Corrupted cipher header');
      }
      return Buffer.from(raw.slice(prefix.length), 'base64').toString('utf8');
    },
  };
}

function makePayload(overrides = {}) {
  const nowIso = '2026-12-01T10:00:00.000Z';
  const subEndsIso = new Date(Date.parse(nowIso) + 30 * MS_PER_DAY).toISOString();
  const leaseEndsIso = new Date(Date.parse(nowIso) + 14 * MS_PER_DAY).toISOString();
  return {
    ver: 1,
    gym_id: '11111111-1111-4111-8111-111111111111',
    session_id: '22222222-2222-4222-8222-222222222222',
    installation_id: '33333333-3333-4333-8333-333333333333',
    status: 'active',
    plan_type: 'monthly',
    subscription_ends_at: subEndsIso,
    grace_period_days: 3,
    lease_ends_at: leaseEndsIso,
    server_utc: nowIso,
    iat: Math.floor(Date.parse(nowIso) / 1000),
    ...overrides,
  };
}

describe('Phase S2.2: Licensing Cryptography, Encrypted Vault, Monotonic Clock & Evaluator', () => {
  describe('tokenVerifier.js -- Ed25519 sign/verify parity with signing.ts', () => {
    it('verifies valid tokens signed identically to Supabase WebCrypto Edge Runtime (PEM and SPKI Base64)', async () => {
      const keys = makeTestKeyPair();
      const payload = makePayload();
      const token = await signLikeEdgeFunction(payload, keys.privateDer);

      const resPem = verifyLeaseToken(token, payload.installation_id, { publicKey: keys.publicPem });
      expect(resPem.valid).toBe(true);
      expect(resPem.payload).toEqual(payload);

      const resB64 = verifyLeaseToken(token, payload.installation_id, { publicKey: keys.publicB64 });
      expect(resB64.valid).toBe(true);
      expect(resB64.payload.gym_id).toBe(payload.gym_id);
    });

    it('rejects tampered payloads, wrong installation_id, corrupted signatures, and malformed shapes', async () => {
      const keys = makeTestKeyPair();
      const payload = makePayload();
      const token = await signLikeEdgeFunction(payload, keys.privateDer);
      const [origPayloadB64, origSigB64] = token.split('.');

      // 1. Tamper payload (change expiry to 2099 without resigning)
      const tamperedPayload = { ...payload, subscription_ends_at: '2099-01-01T00:00:00.000Z' };
      const tamperedPayloadB64 = Buffer.from(JSON.stringify(tamperedPayload), 'utf8').toString('base64url');
      const resTampered = verifyLeaseToken(`${tamperedPayloadB64}.${origSigB64}`, payload.installation_id, { publicKey: keys.publicPem });
      expect(resTampered.valid).toBe(false);
      expect(resTampered.reason).toBe('INVALID_SIGNATURE');

      // 2. Wrong installation_id binding
      const otherInstId = '44444444-4444-4444-8444-444444444444';
      const resWrongInst = verifyLeaseToken(token, otherInstId, { publicKey: keys.publicPem });
      expect(resWrongInst.valid).toBe(false);
      expect(resWrongInst.reason).toBe('INSTALLATION_MISMATCH');

      // 3. Corrupted signature bytes
      const flippedSig = origSigB64.slice(0, -2) + (origSigB64.endsWith('AA') ? 'BB' : 'AA');
      const resBadSig = verifyLeaseToken(`${origPayloadB64}.${flippedSig}`, payload.installation_id, { publicKey: keys.publicPem });
      expect(resBadSig.valid).toBe(false);

      // 4. Short signature
      const resShortSig = verifyLeaseToken(`${origPayloadB64}.abcd`, payload.installation_id, { publicKey: keys.publicPem });
      expect(resShortSig.valid).toBe(false);
      expect(resShortSig.reason).toBe('INVALID_SIGNATURE_LENGTH');

      // 5. Missing token / malformed
      expect(verifyLeaseToken('', payload.installation_id, { publicKey: keys.publicPem }).reason).toBe('MISSING_TOKEN');
      expect(verifyLeaseToken('not-a-jwt-token', payload.installation_id, { publicKey: keys.publicPem }).reason).toBe('MALFORMED_TOKEN');
    });

    it('rejects valid signature if required payload field validation fails', async () => {
      const keys = makeTestKeyPair();
      const badPayload = makePayload({ grace_period_days: -2 });
      const token = await signLikeEdgeFunction(badPayload, keys.privateDer);
      const res = verifyLeaseToken(token, badPayload.installation_id, { publicKey: keys.publicPem });
      expect(res.valid).toBe(false);
      expect(res.reason).toBe('INVALID_GRACE_DAYS');
    });
  });

  describe('vaultStorage.js -- DPAPI encrypted vault & mock Registry storage', () => {
    it('initializes with a random UUID v4 installation_id and encrypts/decrypts round-trips', async () => {
      const registryAdapter = makeMockRegistry();
      const safeStorageAdapter = makeMockSafeStorage();
      const vault = createVaultStorage({ registryAdapter, safeStorageAdapter });

      const initRes = await vault.initVault();
      expect(initRes.initialized).toBe(true);
      expect(initRes.recoveredFromCorruption).toBe(false);
      expect(initRes.vault.installation_id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(initRes.vault.lease_token).toBeNull();

      // Verify raw registry value is encrypted (does not leak UUID plaintext)
      const rawStored = Array.from(registryAdapter.store.values())[0];
      expect(rawStored).not.toContain(initRes.vault.installation_id);

      // Save lease and read back
      const saved = await vault.saveLease({
        leaseToken: 'payload123.sig456',
        clockState: {
          max_seen_utc: '2026-12-01T10:00:00.000Z',
          virtual_now_utc: '2026-12-01T10:00:00.000Z',
          rollback_strikes: 1,
          last_server_sync_utc: '2026-12-01T10:00:00.000Z',
          clock_tampered: false,
        },
      });
      expect(saved.lease_token).toBe('payload123.sig456');
      expect(saved.signature).toBe('sig456');
      expect(saved.clock_state.rollback_strikes).toBe(1);

      // clearLease clears token/signature but preserves installation_id & clock_state
      const clearedLease = await vault.clearLease();
      expect(clearedLease.lease_token).toBeNull();
      expect(clearedLease.signature).toBeNull();
      expect(clearedLease.installation_id).toBe(initRes.vault.installation_id);
      expect(clearedLease.clock_state.rollback_strikes).toBe(1);

      // clearVault deletes Registry entry
      await vault.clearVault();
      expect(registryAdapter.store.size).toBe(0);
    });

    it('recovers cleanly from corrupted blob or DPAPI machine mismatch without crashing', async () => {
      const registryAdapter = makeMockRegistry();
      const safeStorageGood = makeMockSafeStorage();
      const vault1 = createVaultStorage({ registryAdapter, safeStorageAdapter: safeStorageGood });
      const first = await vault1.initVault();
      await vault1.saveLease({ leaseToken: 'abc.def' });

      // Simulate copying registry blob to another PC / user where DPAPI decrypt fails
      const safeStorageFailing = makeMockSafeStorage({ failDecrypt: true });
      const vaultOtherPc = createVaultStorage({ registryAdapter, safeStorageAdapter: safeStorageFailing });
      const readRes = await vaultOtherPc.readVault();
      expect(readRes.exists).toBe(true);
      expect(readRes.recoveredFromCorruption).toBe(true);
      expect(readRes.vault.lease_token).toBeNull();
      expect(readRes.vault.installation_id).not.toBe(first.vault.installation_id);

      // Simulate truncated/invalid base64 written directly into Registry
      await registryAdapter.writeValue('HKCU\\Software\\GymPro\\Vault', 'VaultBlob', 'NOT_VALID_CIPHER_TEXT');
      const recovered = await vault1.initVault();
      expect(recovered.recoveredFromCorruption).toBe(true);
      expect(recovered.vault.lease_token).toBeNull();
    });
  });

  describe('monotonicClock.js -- Virtual hrtime progression & anti-tamper lock', () => {
    it('advances monotonically via hrtime, tolerates 30-min initial server skew and <=5m jitter', async () => {
      const registryAdapter = makeMockRegistry();
      const vaultStorage = createVaultStorage({ registryAdapter, safeStorageAdapter: makeMockSafeStorage() });

      // OS clock is legitimately 20 minutes behind Cairo UTC (within 30-minute tolerance window)
      const serverStartMs = Date.parse('2026-12-01T12:00:00.000Z');
      let osNowMs = serverStartMs - 20 * MS_PER_MIN;
      let hrNowNs = 1_000_000_000n;

      const clock = createMonotonicClock({
        vaultStorage,
        nowFn: () => osNowMs,
        hrtimeFn: () => hrNowNs,
      });

      const synced = await clock.syncFromServer('2026-12-01T12:00:00.000Z');
      expect(synced.rollback_strikes).toBe(0);
      expect(synced.clock_tampered).toBe(false);
      expect(clock.nowIso()).toBe('2026-12-01T12:00:00.000Z');

      // Advance 6 hours via hrtime while OS advances 6h minus 3m minor NTP correction (<= 5m threshold)
      hrNowNs += BigInt(6 * MS_PER_HOUR) * 1_000_000n;
      osNowMs += 6 * MS_PER_HOUR - 3 * MS_PER_MIN;
      const tickRes = await clock.tick({ persist: true });
      expect(tickRes.rollback_strikes).toBe(0);
      expect(tickRes.clock_tampered).toBe(false);
      expect(tickRes.strike_recorded).toBe(false);
      expect(clock.nowIso()).toBe('2026-12-01T18:00:00.000Z');
    });

    it('defeats repeated 23h/day rollback exploits via hrtime virtual clock and locks on 2nd strike until syncFromServer', async () => {
      const registryAdapter = makeMockRegistry();
      const vaultStorage = createVaultStorage({ registryAdapter, safeStorageAdapter: makeMockSafeStorage() });

      const startMs = Date.parse('2026-12-01T10:00:00.000Z');
      let osNowMs = startMs;
      let hrNowNs = 0n;

      const clock = createMonotonicClock({
        vaultStorage,
        nowFn: () => osNowMs,
        hrtimeFn: () => hrNowNs,
      });

      await clock.syncFromServer('2026-12-01T10:00:00.000Z');

      // Day 2: 24 real hours pass via hrtime, attacker rolls Windows clock back 23 hours!
      hrNowNs += BigInt(24 * MS_PER_HOUR) * 1_000_000n;
      osNowMs = startMs + 1 * MS_PER_HOUR;

      const strike1 = await clock.tick();
      expect(strike1.strike_recorded).toBe(true);
      expect(strike1.rollback_strikes).toBe(1);
      expect(strike1.clock_tampered).toBe(false);
      // Effective time stayed monotonic on Dec 2 (immune to OS rollback!)
      expect(clock.nowIso()).toBe('2026-12-02T10:00:00.000Z');

      // Day 3: another 24 hours pass, OS clock rolled back again (stays 46h behind virtual clock!)
      hrNowNs += BigInt(24 * MS_PER_HOUR) * 1_000_000n;
      osNowMs = startMs + 2 * MS_PER_HOUR;

      const strike2 = await clock.tick();
      expect(strike2.strike_recorded).toBe(true);
      expect(strike2.rollback_strikes).toBe(2);
      expect(strike2.clock_tampered).toBe(true);
      expect(clock.nowIso()).toBe('2026-12-03T10:00:00.000Z');

      // Verify state persisted across cold restart into encrypted Registry Vault
      const clockRestarted = createMonotonicClock({
        vaultStorage,
        nowFn: () => osNowMs,
        hrtimeFn: () => 500n,
      });
      const bootState = await clockRestarted.initialize();
      expect(bootState.clock_tampered).toBe(true);
      expect(bootState.rollback_strikes).toBeGreaterThanOrEqual(2);

      // Reconnecting online fixes OS time & syncFromServer resets strikes & tamper lock
      osNowMs = Date.parse('2026-12-03T10:05:00.000Z');
      const cleared = await clockRestarted.syncFromServer('2026-12-03T10:05:00.000Z');
      expect(cleared.rollback_strikes).toBe(0);
      expect(cleared.clock_tampered).toBe(false);
      expect(cleared.max_seen_utc).toBe('2026-12-03T10:05:00.000Z');
    });

    it('immediately locks clock_tampered when OS clock sits behind latest local DB transaction timestamp', async () => {
      const registryAdapter = makeMockRegistry();
      const vaultStorage = createVaultStorage({ registryAdapter, safeStorageAdapter: makeMockSafeStorage() });

      // OS clock is turned back to Nov 15, while SQLite already has a payment recorded on Dec 10!
      const osRolledBackMs = Date.parse('2026-11-15T09:00:00.000Z');
      const clock = createMonotonicClock({
        vaultStorage,
        nowFn: () => osRolledBackMs,
        hrtimeFn: () => 1000n,
      });

      const state = await clock.initialize({ latestDbTimestampUtc: '2026-12-10T15:30:00.000Z' });
      expect(state.clock_tampered).toBe(true);
      expect(state.rollback_strikes).toBeGreaterThanOrEqual(2);
      expect(Date.parse(state.virtual_now_utc)).toBeGreaterThanOrEqual(Date.parse('2026-12-10T15:30:00.000Z'));
    });
  });

  describe('licenseEvaluator.js -- All 10 states, dynamic grace periods & Owner-only banner shielding', () => {
    it('evaluates NO_LICENSE, INVALID_SIGNATURE, CLOCK_TAMPERED, SUSPENDED, FROZEN with allowBackupExport=true', () => {
      const baseNow = '2026-12-01T10:00:00.000Z';
      const verified = { valid: true, payload: makePayload() };

      const noLic = evaluateLicense(null, baseNow, { clock_tampered: false });
      expect(noLic.state).toBe(LICENSE_STATES.NO_LICENSE);
      expect(noLic.allowAppAccess).toBe(false);
      expect(noLic.allowBackupExport).toBe(true);

      const badSig = evaluateLicense({ valid: false, reason: 'INVALID_SIGNATURE' }, baseNow, {});
      expect(badSig.state).toBe(LICENSE_STATES.INVALID_SIGNATURE);
      expect(badSig.allowAppAccess).toBe(false);
      expect(badSig.allowBackupExport).toBe(true);

      const tampered = evaluateLicense(verified, baseNow, { clock_tampered: true, rollback_strikes: 2 });
      expect(tampered.state).toBe(LICENSE_STATES.CLOCK_TAMPERED);
      expect(tampered.allowAppAccess).toBe(false);
      expect(tampered.allowBackupExport).toBe(true);
      expect(tampered.requiresOnlineSync).toBe(true);

      const suspended = evaluateLicense({ valid: true, payload: makePayload({ status: 'suspended' }) }, baseNow, {});
      expect(suspended.state).toBe(LICENSE_STATES.SUSPENDED);
      expect(suspended.allowAppAccess).toBe(false);
      expect(suspended.allowBackupExport).toBe(true);

      const frozen = evaluateLicense({ valid: true, payload: makePayload({ status: 'frozen' }) }, baseNow, {});
      expect(frozen.state).toBe(LICENSE_STATES.FROZEN);
      expect(frozen.allowAppAccess).toBe(false);
      expect(frozen.allowBackupExport).toBe(true);
    });

    it('evaluates ACTIVE, EXPIRING_SOON (<=5d), GRACE_PERIOD (monthly 3d, quarterly 7d, yearly 14d), EXPIRED, LEASE_EXPIRED', () => {
      const startMs = Date.parse('2026-12-01T00:00:00.000Z');
      const subEnds = new Date(startMs + 30 * MS_PER_DAY).toISOString(); // Day 30
      const leaseEndsLong = new Date(startMs + 60 * MS_PER_DAY).toISOString();

      // Day 10 -> ACTIVE (20d remaining, no banner)
      const activeEval = evaluateLicense(
        { valid: true, payload: makePayload({ subscription_ends_at: subEnds, lease_ends_at: leaseEndsLong, grace_period_days: 3 }) },
        startMs + 10 * MS_PER_DAY,
        {},
      );
      expect(activeEval.state).toBe(LICENSE_STATES.ACTIVE);
      expect(activeEval.allowAppAccess).toBe(true);
      expect(activeEval.ownerBanner).toBeNull();

      // Day 27 -> EXPIRING_SOON (3d left) -> owner gets banner, reception gets null
      const expiringOwner = evaluateLicense(
        { valid: true, payload: makePayload({ subscription_ends_at: subEnds, lease_ends_at: leaseEndsLong, grace_period_days: 3 }) },
        startMs + 27 * MS_PER_DAY,
        {},
        { userRole: 'owner' },
      );
      expect(expiringOwner.state).toBe(LICENSE_STATES.EXPIRING_SOON);
      expect(expiringOwner.allowAppAccess).toBe(true);
      expect(expiringOwner.subscriptionDaysRemaining).toBe(3);
      expect(expiringOwner.ownerBanner?.type).toBe('expiring_soon');

      const expiringReception = evaluateLicense(
        { valid: true, payload: makePayload({ subscription_ends_at: subEnds, lease_ends_at: leaseEndsLong, grace_period_days: 3 }) },
        startMs + 27 * MS_PER_DAY,
        {},
        { userRole: 'reception' },
      );
      expect(expiringReception.ownerBanner).toBeNull();
      expect(getOwnerBannerForRole(expiringOwner, 'reception')).toBeNull();
      expect(getOwnerBannerForRole(expiringOwner, 'owner')?.type).toBe('expiring_soon');

      // Day 32 (2 days past monthly end, within 3-day grace) -> GRACE_PERIOD
      const graceMonthly = evaluateLicense(
        { valid: true, payload: makePayload({ plan_type: 'monthly', subscription_ends_at: subEnds, lease_ends_at: leaseEndsLong, grace_period_days: 3 }) },
        startMs + 32 * MS_PER_DAY,
        {},
      );
      expect(graceMonthly.state).toBe(LICENSE_STATES.GRACE_PERIOD);
      expect(graceMonthly.allowAppAccess).toBe(true);
      expect(graceMonthly.graceDaysRemaining).toBe(1);
      expect(graceMonthly.ownerBanner?.type).toBe('grace_period');

      // Day 34 -> Monthly EXPIRED
      const expiredMonthly = evaluateLicense(
        { valid: true, payload: makePayload({ plan_type: 'monthly', subscription_ends_at: subEnds, lease_ends_at: leaseEndsLong, grace_period_days: 3 }) },
        startMs + 34 * MS_PER_DAY,
        {},
      );
      expect(expiredMonthly.state).toBe(LICENSE_STATES.EXPIRED);
      expect(expiredMonthly.allowAppAccess).toBe(false);
      expect(expiredMonthly.allowBackupExport).toBe(true);

      // Quarterly 7-day grace: Day 36 still allowed in grace, Day 38 expired
      expect(
        evaluateLicense(
          { valid: true, payload: makePayload({ plan_type: 'quarterly', subscription_ends_at: subEnds, lease_ends_at: leaseEndsLong, grace_period_days: 7 }) },
          startMs + 36 * MS_PER_DAY,
          {},
        ).state,
      ).toBe(LICENSE_STATES.GRACE_PERIOD);
      expect(
        evaluateLicense(
          { valid: true, payload: makePayload({ plan_type: 'quarterly', subscription_ends_at: subEnds, lease_ends_at: leaseEndsLong, grace_period_days: 7 }) },
          startMs + 38 * MS_PER_DAY,
          {},
        ).state,
      ).toBe(LICENSE_STATES.EXPIRED);

      // Yearly 14-day grace: Day 43 still allowed in grace, Day 45 expired
      expect(
        evaluateLicense(
          { valid: true, payload: makePayload({ plan_type: 'yearly', subscription_ends_at: subEnds, lease_ends_at: leaseEndsLong, grace_period_days: 14 }) },
          startMs + 43 * MS_PER_DAY,
          {},
        ).state,
      ).toBe(LICENSE_STATES.GRACE_PERIOD);
      expect(
        evaluateLicense(
          { valid: true, payload: makePayload({ plan_type: 'yearly', subscription_ends_at: subEnds, lease_ends_at: leaseEndsLong, grace_period_days: 14 }) },
          startMs + 45 * MS_PER_DAY,
          {},
        ).state,
      ).toBe(LICENSE_STATES.EXPIRED);

      // 14-day offline lease expired while subscription still active (Day 15, lease ended Day 14) -> LEASE_EXPIRED
      const leaseExpired = evaluateLicense(
        { valid: true, payload: makePayload({ subscription_ends_at: subEnds, lease_ends_at: new Date(startMs + 14 * MS_PER_DAY).toISOString(), grace_period_days: 3 }) },
        startMs + 15 * MS_PER_DAY,
        {},
      );
      expect(leaseExpired.state).toBe(LICENSE_STATES.LEASE_EXPIRED);
      expect(leaseExpired.allowAppAccess).toBe(false);
      expect(leaseExpired.allowBackupExport).toBe(true);
      expect(leaseExpired.requiresOnlineSync).toBe(true);

      // Admin custom grace override (10 days on monthly plan)
      const customGrace = evaluateLicense(
        { valid: true, payload: makePayload({ plan_type: 'monthly', subscription_ends_at: subEnds, lease_ends_at: leaseEndsLong, grace_period_days: 10 }) },
        startMs + 39 * MS_PER_DAY,
        {},
      );
      expect(customGrace.state).toBe(LICENSE_STATES.GRACE_PERIOD);
      expect(customGrace.graceDaysTotal).toBe(10);
      expect(customGrace.graceDaysRemaining).toBe(1);

      // EXPIRED takes precedence over LEASE_EXPIRED when both have passed
      const bothExpired = evaluateLicense(
        { valid: true, payload: makePayload({ subscription_ends_at: subEnds, lease_ends_at: new Date(startMs + 14 * MS_PER_DAY).toISOString(), grace_period_days: 3 }) },
        startMs + 40 * MS_PER_DAY,
        {},
      );
      expect(bothExpired.state).toBe(LICENSE_STATES.EXPIRED);
    });
  });

  describe('Additional edge cases: concurrency, threshold boundaries & rapid rollbacks', () => {
    it('serializes concurrent vault writes via internal mutex without dropping state updates', async () => {
      const registryAdapter = makeMockRegistry();
      const vault = createVaultStorage({ registryAdapter, safeStorageAdapter: makeMockSafeStorage() });
      await vault.initVault();

      await Promise.all([
        vault.saveLease({ leaseToken: 'tokA.sigA' }),
        vault.saveClockState({
          max_seen_utc: '2026-12-05T00:00:00.000Z',
          virtual_now_utc: '2026-12-05T00:00:00.000Z',
          rollback_strikes: 1,
          last_server_sync_utc: '2026-12-01T00:00:00.000Z',
          clock_tampered: false,
        }),
      ]);

      const readBack = await vault.readVault();
      expect(readBack.vault.lease_token).toBe('tokA.sigA');
      expect(readBack.vault.clock_state.rollback_strikes).toBe(1);
    });

    it('enforces >5 min rollback threshold and locks immediately on rapid 2nd in-session rollback', async () => {
      const registryAdapter = makeMockRegistry();
      const vaultStorage = createVaultStorage({ registryAdapter, safeStorageAdapter: makeMockSafeStorage() });
      const t0 = Date.parse('2026-12-01T12:00:00.000Z');
      let osNowMs = t0;
      const hrNowNs = 1_000_000n;

      const clock = createMonotonicClock({
        vaultStorage,
        nowFn: () => osNowMs,
        hrtimeFn: () => hrNowNs,
      });

      await clock.syncFromServer('2026-12-01T12:00:00.000Z');

      // Exact 5-minute backward drift is tolerated (must be strictly > 5 min)
      osNowMs = t0 - 5 * MS_PER_MIN;
      expect((await clock.tick()).rollback_strikes).toBe(0);

      // 6-minute backward jump -> Strike 1
      osNowMs = t0 - 6 * MS_PER_MIN;
      const s1 = await clock.tick();
      expect(s1.rollback_strikes).toBe(1);
      expect(s1.clock_tampered).toBe(false);

      // Rapid 2nd jump backward by another 10 minutes -> Strike 2 -> Tampered
      osNowMs = t0 - 16 * MS_PER_MIN;
      const s2 = await clock.tick();
      expect(s2.rollback_strikes).toBe(2);
      expect(s2.clock_tampered).toBe(true);
      expect(clock.today()).toBe('2026-12-01');
    });
  });
});
