'use strict';

const os = require('os');
const { CLOCK_TICK_INTERVAL_MS, HEARTBEAT_INTERVAL_MS } = require('./licenseConfig');
const { getOwnerBannerForRole } = require('./licenseEvaluator');
const { queryLatestDbTimestampUtc, normalizeDbTimestampToIso } = require('./dbTimestampReader');
const { createAdminMessagesStore } = require('./adminMessagesStore');

function createLicenseService(deps = {}) {
  const {
    vaultStorage, tokenVerifier, monotonicClock, licenseEvaluator, apiClient,
    db, repos = {}, getAppVersion, deviceLabelProvider,
    adminMessagesStore = createAdminMessagesStore(),
    clockIntervalMs = CLOCK_TICK_INTERVAL_MS,
    heartbeatIntervalMs = HEARTBEAT_INTERVAL_MS,
  } = deps;

  let initialized = false;
  let cachedVault = null;
  let clockTimer = null;
  let heartbeatTimer = null;
  let inFlightHeartbeat = null;
  let pendingTelegramSync = { hasPending: false, chatId: undefined };
  let lastEmittedKey = null;
  const statusListeners = new Set();
  const messageListeners = new Set();

  const resolveAppVersion = () => (typeof getAppVersion === 'function' ? String(getAppVersion() || '1.0.0') : '1.0.0');

  function resolveDeviceLabel(override) {
    if (typeof override === 'string' && override.trim()) return override.trim();
    if (typeof deviceLabelProvider === 'function') return String(deviceLabelProvider() || 'Desktop-PC');
    try { return os.hostname() || 'Desktop-PC'; } catch { return 'Desktop-PC'; }
  }

  function getVerifiedLocalTelegramChatId() {
    try {
      const tg = repos?.backupData?.getTelegramSettings?.();
      if (tg?.telegram_verified === '1' && tg?.telegram_chat_id && String(tg.telegram_chat_id).trim()) {
        return String(tg.telegram_chat_id).trim();
      }
    } catch {}
    return undefined;
  }

  async function ensureVaultLoaded() {
    if (!cachedVault) cachedVault = (await vaultStorage.initVault()).vault;
    return cachedVault;
  }

  function notifyListeners(status, force = false) {
    const key = status ? `${status.state}:${status.rollbackStrikes}:${status.allowAppAccess}` : '';
    if (!force && key === lastEmittedKey) return;
    lastEmittedKey = key;
    for (const fn of statusListeners) {
      try { fn(status); } catch {}
    }
  }

  function evaluateSnapshot(vault, role) {
    const verified = tokenVerifier.verifyLeaseToken(vault.lease_token, vault.installation_id);
    const clockState = monotonicClock.getState();
    const evaluation = licenseEvaluator.evaluateLicense(
      verified, clockState.virtual_now_utc, clockState,
      role !== undefined ? { userRole: role } : {},
    );
    return {
      ...evaluation,
      installationId: vault.installation_id,
      serverUtc: verified?.payload?.server_utc || clockState.last_server_sync_utc || null,
      lastServerSyncUtc: clockState.last_server_sync_utc || null,
      hasSession: Boolean(verified?.valid && verified.payload?.session_id),
    };
  }

  async function dispatchStrikeReport(strikeReport) {
    if (!strikeReport) return { ok: false, skipped: true };
    const vault = await ensureVaultLoaded();
    const verified = tokenVerifier.verifyLeaseToken(vault.lease_token, vault.installation_id);
    if (!verified.valid || !verified.payload?.session_id) return { ok: false, skipped: true, reason: 'NO_SESSION' };

    const res = await apiClient.reportStrike({
      sessionId: verified.payload.session_id,
      installationId: vault.installation_id,
      strikes: strikeReport.strikeCount,
      clientUtc: strikeReport.detectedUtc,
      virtualUtc: monotonicClock.nowIso(),
      maxSeenUtc: strikeReport.maxSeenUtc,
      reason: strikeReport.reason,
      appVersion: resolveAppVersion(),
    });
    if (!res.ok) return { ok: false, offline: Boolean(res.offline), code: res.code, error: res.error };

    cachedVault = await vaultStorage.updateVault((v) => ({
      ...v,
      clock_state: { ...v.clock_state, pending_strike_report: null },
    }));
    await monotonicClock.initialize({ persist: false });
    return { ok: true };
  }

  async function handleClockTick() {
    if (!initialized) return null;
    const latestDbTs = queryLatestDbTimestampUtc(db);
    const clockState = await monotonicClock.tick({ persist: true, latestDbTimestampUtc: latestDbTs });
    cachedVault = (await vaultStorage.readVault()).vault;
    if (clockState.strike_recorded && clockState.pending_strike_report) {
      await dispatchStrikeReport(clockState.pending_strike_report).catch(() => {});
    }
    const status = evaluateSnapshot(cachedVault);
    notifyListeners(status);
    return status;
  }

  function startSchedulers() {
    if (!clockTimer && clockIntervalMs > 0) {
      clockTimer = setInterval(() => { void handleClockTick(); }, clockIntervalMs);
      if (typeof clockTimer.unref === 'function') clockTimer.unref();
    }
    if (!heartbeatTimer && heartbeatIntervalMs > 0) {
      heartbeatTimer = setInterval(() => { void heartbeat({ reason: 'scheduled' }); }, heartbeatIntervalMs);
      if (typeof heartbeatTimer.unref === 'function') heartbeatTimer.unref();
    }
  }

  async function initialize(opts = {}) {
    const { runStartupHeartbeat = true, startSchedulers: shouldStart = true } = opts;
    cachedVault = (await vaultStorage.initVault()).vault;
    const clockState = await monotonicClock.initialize({
      latestDbTimestampUtc: queryLatestDbTimestampUtc(db), persist: true,
    });
    cachedVault = (await vaultStorage.readVault()).vault;
    initialized = true;
    if (shouldStart) startSchedulers();
    if (clockState.strike_recorded && clockState.pending_strike_report) {
      void dispatchStrikeReport(clockState.pending_strike_report).catch(() => {});
    }
    const status = evaluateSnapshot(cachedVault);
    notifyListeners(status, true);
    if (runStartupHeartbeat && status.hasSession) void heartbeat({ reason: 'startup' });
    return status;
  }

  async function getStatus(role) {
    if (!initialized) {
      await initialize({ runStartupHeartbeat: false, startSchedulers: true });
    } else {
      await monotonicClock.tick({ persist: false, latestDbTimestampUtc: queryLatestDbTimestampUtc(db) });
      cachedVault = (await vaultStorage.readVault()).vault;
    }
    return evaluateSnapshot(cachedVault, role);
  }

  async function getOwnerBanner(role) {
    return getOwnerBannerForRole(await getStatus(role), role);
  }

  async function activate({ email, password, confirmTransfer = false, deviceLabel } = {}) {
    if (!initialized) await initialize({ runStartupHeartbeat: false, startSchedulers: true });
    const vault = await ensureVaultLoaded();
    const localTgChatId = getVerifiedLocalTelegramChatId();

    const res = await apiClient.activate({
      email, password, installationId: vault.installation_id,
      deviceLabel: resolveDeviceLabel(deviceLabel), confirmTransfer: Boolean(confirmTransfer),
      telegramChatId: localTgChatId, appVersion: resolveAppVersion(),
    });
    if (!res.ok) {
      if (res.code === 'TRANSFER_REQUIRED') {
        return {
          success: false, offline: false, code: 'TRANSFER_REQUIRED', error: res.error,
          activeDeviceLabel: res.data?.active_device_label || 'Previous PC',
          lastHeartbeatAt: res.data?.last_heartbeat_at || null,
          transfersUsed: res.data?.transfers_used ?? 0,
          maxTransfers: res.data?.max_transfers ?? 2,
          remainingTransfers: res.data?.remaining_transfers ?? 0,
        };
      }
      return { success: false, offline: Boolean(res.offline), code: res.code, error: res.error, ...(res.data || {}) };
    }

    const token = res.data?.token;
    const verified = tokenVerifier.verifyLeaseToken(token, vault.installation_id);
    if (!verified.valid) return { success: false, offline: false, code: 'INVALID_SIGNATURE', error: verified.error || 'Invalid signature.' };

    const syncedClock = await monotonicClock.syncFromServer(verified.payload.server_utc, { persist: false });
    cachedVault = await vaultStorage.saveLease({ leaseToken: token, signature: verified.signature, clockState: syncedClock });
    if (localTgChatId !== undefined) pendingTelegramSync = { hasPending: false, chatId: undefined };

    const status = evaluateSnapshot(cachedVault);
    notifyListeners(status, true);
    return {
      success: true, transferred: Boolean(res.data.transferred),
      remainingTransfers: res.data.remaining_transfers ?? 2, maxTransfers: res.data.max_transfers ?? 2, status,
    };
  }

  async function runHeartbeatInternal(opts = {}) {
    if (!initialized) await initialize({ runStartupHeartbeat: false, startSchedulers: true });
    const vault = await ensureVaultLoaded();
    const verified = tokenVerifier.verifyLeaseToken(vault.lease_token, vault.installation_id);
    if (!verified.valid || !verified.payload?.session_id) {
      return { ok: false, skipped: true, reason: 'NO_SESSION', status: evaluateSnapshot(vault) };
    }
    const clockState = monotonicClock.getState();
    if (clockState.pending_strike_report) await dispatchStrikeReport(clockState.pending_strike_report).catch(() => {});

    let tgToSend;
    if (opts.telegramChatIdOverride !== undefined) tgToSend = opts.telegramChatIdOverride;
    else if (pendingTelegramSync.hasPending) tgToSend = pendingTelegramSync.chatId;
    else if (opts.forceTelegramSync) tgToSend = getVerifiedLocalTelegramChatId() ?? null;

    const res = await apiClient.heartbeat({
      sessionId: verified.payload.session_id, installationId: vault.installation_id,
      appVersion: resolveAppVersion(), telegramChatId: tgToSend,
    });
    if (res.offline) return { ok: false, offline: true, code: res.code, error: res.error, status: evaluateSnapshot(vault) };

    if (res.code === 'SESSION_REVOKED' || res.code === 'SESSION_INVALID') {
      cachedVault = await vaultStorage.clearLease();
      const status = evaluateSnapshot(cachedVault);
      notifyListeners(status, true);
      return { ok: false, revoked: true, code: res.code, error: res.error, status };
    }

    if (res.ok && res.data?.token) {
      const nextVerified = tokenVerifier.verifyLeaseToken(res.data.token, vault.installation_id);
      if (!nextVerified.valid) return { ok: false, code: 'INVALID_SIGNATURE', error: nextVerified.error, status: evaluateSnapshot(vault) };
      if (tgToSend !== undefined && pendingTelegramSync.hasPending && pendingTelegramSync.chatId === tgToSend) {
        pendingTelegramSync = { hasPending: false, chatId: undefined };
      }
      const syncedClock = await monotonicClock.syncFromServer(nextVerified.payload.server_utc, { persist: false });
      cachedVault = await vaultStorage.saveLease({ leaseToken: res.data.token, signature: nextVerified.signature, clockState: syncedClock });
      if (Array.isArray(res.data.messages) && adminMessagesStore) {
        const synced = adminMessagesStore.syncFromHeartbeat(res.data.messages);
        if (synced.changed || res.data.messages.length > 0) {
          for (const fn of messageListeners) {
            try { fn({ updatedAt: Date.now() }); } catch {}
          }
        }
      }
      const status = evaluateSnapshot(cachedVault);
      notifyListeners(status, true);
      return { ok: true, status };
    }
    return { ok: false, code: res.code, error: res.error, status: evaluateSnapshot(vault) };
  }

  function heartbeat(opts = {}) {
    if (inFlightHeartbeat) return inFlightHeartbeat;
    inFlightHeartbeat = Promise.resolve().then(() => runHeartbeatInternal(opts)).finally(() => { inFlightHeartbeat = null; });
    return inFlightHeartbeat;
  }

  async function syncTelegramChatId(chatId) {
    const normalized = typeof chatId === 'string' && chatId.trim() ? chatId.trim() : null;
    pendingTelegramSync = { hasPending: true, chatId: normalized };
    try { return await heartbeat({ telegramChatIdOverride: normalized, reason: 'telegram_sync' }); }
    catch { return { ok: false, offline: true }; }
  }

  function onStatusChange(fn) {
    if (typeof fn === 'function') statusListeners.add(fn);
    return () => statusListeners.delete(fn);
  }
  function onMessagesUpdated(fn) {
    if (typeof fn === 'function') messageListeners.add(fn);
    return () => messageListeners.delete(fn);
  }
  const getAdminMessages = (role) => adminMessagesStore.getForRole(role);
  const markAdminMessageRead = (id) => adminMessagesStore.markRead(id);
  const dismissAdminBanner = (id) => adminMessagesStore.dismissBanner(id);

  async function shutdown() {
    if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    if (initialized) { try { await monotonicClock.flush(); } catch {} }
  }

  return {
    initialize, getStatus, getOwnerBanner, activate, heartbeat, syncTelegramChatId,
    onStatusChange, onMessagesUpdated, getAdminMessages, markAdminMessageRead, dismissAdminBanner, shutdown,
  };
}

module.exports = { createLicenseService, queryLatestDbTimestampUtc, normalizeDbTimestampToIso };
