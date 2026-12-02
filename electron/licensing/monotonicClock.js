'use strict';

const {
  CLOCK_SYNC_TOLERANCE_MS,
  CLOCK_ROLLBACK_THRESHOLD_MS,
  MAX_OFFLINE_STRIKES,
} = require('./licenseConfig');
const { createDefaultClockState, normalizeClockState } = require('./vaultStorage');

const STRIKE_RECHECK_COOLDOWN_MS = 60 * 60 * 1000;

function parseIsoMs(iso) {
  if (typeof iso !== 'string' || !iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function createMonotonicClock(options = {}) {
  const vaultStorage = options.vaultStorage;
  const nowFn = typeof options.nowFn === 'function' ? options.nowFn : () => Date.now();
  const hrtimeFn = typeof options.hrtimeFn === 'function' ? options.hrtimeFn : () => process.hrtime.bigint();
  const syncToleranceMs = options.syncToleranceMs ?? CLOCK_SYNC_TOLERANCE_MS;
  const rollbackThresholdMs = options.rollbackThresholdMs ?? CLOCK_ROLLBACK_THRESHOLD_MS;
  const maxOfflineStrikes = options.maxOfflineStrikes ?? MAX_OFFLINE_STRIKES;
  const strikeRecheckCooldownMs = options.strikeRecheckCooldownMs ?? STRIKE_RECHECK_COOLDOWN_MS;

  let initialized = false;
  let clockState = createDefaultClockState();
  let anchorVirtualMs = nowFn();
  let anchorHrNs = hrtimeFn();
  let lastObservedOsMs = anchorVirtualMs;
  let lastStrikeAnchorMs = null;

  function computeHrVirtualMs(hrNow) {
    const elapsedNs = hrNow > anchorHrNs ? hrNow - anchorHrNs : 0n;
    const elapsedMs = Number(elapsedNs / 1_000_000n);
    return anchorVirtualMs + elapsedMs;
  }

  function applyStrike(reason, detectedMs, highWaterMs, forceTamper = false) {
    const nextStrikes = forceTamper
      ? Math.max(clockState.rollback_strikes + 1, maxOfflineStrikes)
      : clockState.rollback_strikes + 1;

    clockState.rollback_strikes = nextStrikes;
    if (nextStrikes >= maxOfflineStrikes || forceTamper) {
      clockState.clock_tampered = true;
    }

    clockState.pending_strike_report = {
      reason,
      strikeCount: nextStrikes,
      detectedUtc: new Date(detectedMs).toISOString(),
      maxSeenUtc: new Date(highWaterMs).toISOString(),
    };

    lastStrikeAnchorMs = highWaterMs;
  }

  async function persistClockState() {
    if (!vaultStorage || typeof vaultStorage.saveClockState !== 'function') {
      return clockState;
    }
    const saved = await vaultStorage.saveClockState(clockState);
    if (saved?.clock_state) {
      clockState = normalizeClockState(saved.clock_state);
    }
    return clockState;
  }

  function formatPublicState(effectiveMs, strikeRecorded = false) {
    return {
      max_seen_utc: clockState.max_seen_utc,
      virtual_now_utc: new Date(effectiveMs).toISOString(),
      rollback_strikes: clockState.rollback_strikes,
      last_server_sync_utc: clockState.last_server_sync_utc,
      clock_tampered: clockState.clock_tampered,
      os_clock_offset_ms: clockState.os_clock_offset_ms,
      pending_strike_report: clockState.pending_strike_report,
      strike_recorded: strikeRecorded,
      effective_now_ms: effectiveMs,
    };
  }

  async function initialize(opts = {}) {
    const { latestDbTimestampUtc = null, persist = true } = opts;
    const rawOsMs = nowFn();
    const hrNow = hrtimeFn();

    if (vaultStorage && typeof vaultStorage.initVault === 'function') {
      const res = await vaultStorage.initVault();
      clockState = normalizeClockState(res?.vault?.clock_state);
    }

    const adjustedOsMs = rawOsMs + (clockState.os_clock_offset_ms || 0);
    const storedMaxMs = parseIsoMs(clockState.max_seen_utc);
    const storedVirtualMs = parseIsoMs(clockState.virtual_now_utc);
    const highWaterMs = Math.max(storedMaxMs, storedVirtualMs);
    const dbHighMs = parseIsoMs(latestDbTimestampUtc);

    let effectiveMs = Math.max(highWaterMs, dbHighMs, adjustedOsMs);
    let dirty = !clockState.max_seen_utc || !clockState.virtual_now_utc;
    let strikeRecorded = false;

    if (dbHighMs > 0 && adjustedOsMs < dbHighMs - rollbackThresholdMs) {
      effectiveMs = Math.max(highWaterMs, dbHighMs);
      applyStrike('db_highwater_rollback', adjustedOsMs, effectiveMs, true);
      dirty = true;
      strikeRecorded = true;
    } else if (highWaterMs > 0 && adjustedOsMs < highWaterMs - rollbackThresholdMs) {
      effectiveMs = highWaterMs;
      applyStrike('startup_rollback', adjustedOsMs, effectiveMs, false);
      dirty = true;
      strikeRecorded = true;
    }

    clockState.max_seen_utc = new Date(Math.max(storedMaxMs, effectiveMs)).toISOString();
    clockState.virtual_now_utc = new Date(effectiveMs).toISOString();

    anchorVirtualMs = effectiveMs;
    anchorHrNs = hrNow;
    lastObservedOsMs = rawOsMs;
    initialized = true;

    if (persist && dirty) {
      await persistClockState();
    }

    return formatPublicState(effectiveMs, strikeRecorded);
  }

  async function tick(opts = {}) {
    const { persist = false, latestDbTimestampUtc = null } = opts;
    if (!initialized) {
      return initialize({ latestDbTimestampUtc, persist });
    }

    const rawOsMs = nowFn();
    const hrNow = hrtimeFn();
    const adjustedOsMs = rawOsMs + (clockState.os_clock_offset_ms || 0);
    const hrVirtualMs = computeHrVirtualMs(hrNow);
    const storedMaxMs = parseIsoMs(clockState.max_seen_utc);
    const highWaterMs = Math.max(storedMaxMs, hrVirtualMs);
    const osDelta = rawOsMs - lastObservedOsMs;
    lastObservedOsMs = rawOsMs;

    const dbHighMs = parseIsoMs(latestDbTimestampUtc);
    let effectiveMs = Math.max(highWaterMs, adjustedOsMs);
    let strikeRecorded = false;

    if (dbHighMs > 0 && adjustedOsMs < dbHighMs - rollbackThresholdMs) {
      effectiveMs = Math.max(highWaterMs, dbHighMs);
      if (lastStrikeAnchorMs === null || osDelta < -rollbackThresholdMs || (hrVirtualMs - lastStrikeAnchorMs) >= strikeRecheckCooldownMs) {
        applyStrike('db_highwater_rollback', adjustedOsMs, effectiveMs, true);
        strikeRecorded = true;
      }
    } else if (adjustedOsMs < highWaterMs - rollbackThresholdMs) {
      effectiveMs = highWaterMs;
      const newBackwardJump = osDelta < -rollbackThresholdMs;
      const firstStrikeInSession = lastStrikeAnchorMs === null;
      const cooldownElapsed = lastStrikeAnchorMs !== null && (hrVirtualMs - lastStrikeAnchorMs) >= strikeRecheckCooldownMs;

      if (newBackwardJump || firstStrikeInSession || cooldownElapsed) {
        applyStrike(newBackwardJump ? 'runtime_os_rollback' : 'virtual_clock_drift_rollback', adjustedOsMs, effectiveMs, false);
        strikeRecorded = true;
      }
    }

    anchorVirtualMs = effectiveMs;
    anchorHrNs = hrNow;
    clockState.max_seen_utc = new Date(Math.max(storedMaxMs, effectiveMs)).toISOString();
    clockState.virtual_now_utc = new Date(effectiveMs).toISOString();

    if (persist || strikeRecorded) {
      await persistClockState();
    }

    return formatPublicState(effectiveMs, strikeRecorded);
  }

  async function syncFromServer(serverUtc, opts = {}) {
    const { persist = true } = opts;
    const serverMs = parseIsoMs(serverUtc);
    if (!serverMs) {
      throw new Error('Invalid serverUtc timestamp passed to syncFromServer');
    }

    const rawOsMs = nowFn();
    const hrNow = hrtimeFn();
    const skewMs = serverMs - rawOsMs;
    const boundedOffset = Math.abs(skewMs) <= syncToleranceMs ? skewMs : 0;

    clockState.max_seen_utc = new Date(serverMs).toISOString();
    clockState.virtual_now_utc = new Date(serverMs).toISOString();
    clockState.last_server_sync_utc = new Date(serverMs).toISOString();
    clockState.rollback_strikes = 0;
    clockState.clock_tampered = false;
    clockState.os_clock_offset_ms = boundedOffset;
    clockState.pending_strike_report = null;

    anchorVirtualMs = serverMs;
    anchorHrNs = hrNow;
    lastObservedOsMs = rawOsMs;
    lastStrikeAnchorMs = null;
    initialized = true;

    if (persist) {
      await persistClockState();
    }

    return formatPublicState(serverMs, false);
  }

  async function flush() {
    return tick({ persist: true });
  }

  function nowMs() {
    if (!initialized) {
      return nowFn();
    }
    const hrNow = hrtimeFn();
    const hrVirtualMs = computeHrVirtualMs(hrNow);
    const adjustedOsMs = nowFn() + (clockState.os_clock_offset_ms || 0);
    return Math.max(hrVirtualMs, adjustedOsMs);
  }

  function now() {
    return new Date(nowMs());
  }

  function nowIso() {
    return new Date(nowMs()).toISOString();
  }

  function today() {
    const d = now();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function getState() {
    return formatPublicState(nowMs(), false);
  }

  return {
    initialize,
    tick,
    syncFromServer,
    flush,
    now,
    nowMs,
    nowIso,
    today,
    getState,
  };
}

module.exports = {
  createMonotonicClock,
  parseIsoMs,
  STRIKE_RECHECK_COOLDOWN_MS,
};
