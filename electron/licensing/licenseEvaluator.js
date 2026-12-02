'use strict';

const { EXPIRING_SOON_DAYS, PLAN_GRACE_DEFAULTS } = require('./licenseConfig');

const MS_PER_DAY = 86_400_000;

const LICENSE_STATES = Object.freeze({
  NO_LICENSE: 'NO_LICENSE',
  INVALID_SIGNATURE: 'INVALID_SIGNATURE',
  CLOCK_TAMPERED: 'CLOCK_TAMPERED',
  SUSPENDED: 'SUSPENDED',
  FROZEN: 'FROZEN',
  LEASE_EXPIRED: 'LEASE_EXPIRED',
  EXPIRED: 'EXPIRED',
  GRACE_PERIOD: 'GRACE_PERIOD',
  EXPIRING_SOON: 'EXPIRING_SOON',
  ACTIVE: 'ACTIVE',
});

function toMs(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Date) {
    const t = value.getTime();
    return Number.isFinite(t) ? t : NaN;
  }
  if (typeof value === 'string' && value.trim()) {
    const t = Date.parse(value);
    return Number.isFinite(t) ? t : NaN;
  }
  return NaN;
}

function getOwnerBannerForRole(evaluation, userRole) {
  if (!evaluation || !evaluation.ownerBanner) return null;
  if (typeof userRole !== 'string' || userRole.trim().toLowerCase() !== 'owner') {
    return null;
  }
  return evaluation.ownerBanner;
}

function extractPayload(verifiedLease) {
  if (!verifiedLease || typeof verifiedLease !== 'object') {
    return { missing: true, invalid: false, reason: 'MISSING_TOKEN', payload: null };
  }
  if (verifiedLease.valid === false) {
    const reason = verifiedLease.reason || 'INVALID_SIGNATURE';
    if (reason === 'MISSING_TOKEN') {
      return { missing: true, invalid: false, reason, payload: null };
    }
    return { missing: false, invalid: true, reason, payload: null };
  }
  if (verifiedLease.valid === true && verifiedLease.payload) {
    return { missing: false, invalid: false, reason: null, payload: verifiedLease.payload };
  }
  if (verifiedLease.ver === 1 && verifiedLease.gym_id) {
    return { missing: false, invalid: false, reason: null, payload: verifiedLease };
  }
  return { missing: false, invalid: true, reason: 'MALFORMED_PAYLOAD', payload: null };
}

function buildResult(fields, options = {}) {
  let ownerBanner = fields.ownerBanner || null;
  if (options.userRole !== undefined && String(options.userRole || '').toLowerCase() !== 'owner') {
    ownerBanner = null;
  }

  return {
    state: fields.state,
    allowAppAccess: Boolean(fields.allowAppAccess),
    allowBackupExport: true,
    requiresActivation: Boolean(fields.requiresActivation),
    requiresOnlineSync: Boolean(fields.requiresOnlineSync),
    reason: fields.reason || fields.state,
    subscriptionDaysRemaining: fields.subscriptionDaysRemaining ?? 0,
    graceDaysRemaining: fields.graceDaysRemaining ?? 0,
    graceDaysTotal: fields.graceDaysTotal ?? 0,
    leaseDaysRemaining: fields.leaseDaysRemaining ?? 0,
    planType: fields.planType || null,
    gymId: fields.gymId || null,
    sessionId: fields.sessionId || null,
    subscriptionEndsAt: fields.subscriptionEndsAt || null,
    graceEndsAt: fields.graceEndsAt || null,
    leaseEndsAt: fields.leaseEndsAt || null,
    rollbackStrikes: fields.rollbackStrikes ?? 0,
    ownerBanner,
  };
}

/**
 * Pure license evaluator across all 10 Stage 2 states.
 * Guarantees allowBackupExport = true across all lock states.
 */
function evaluateLicense(verifiedLease, effectiveNowUtc, clockState = {}, options = {}) {
  const strikes = Number(clockState?.rollback_strikes) || 0;
  const parsed = extractPayload(verifiedLease);
  const p = parsed.payload;

  if (clockState && clockState.clock_tampered === true) {
    return buildResult({
      state: LICENSE_STATES.CLOCK_TAMPERED,
      allowAppAccess: false,
      requiresOnlineSync: true,
      reason: 'CLOCK_TAMPERED',
      planType: p?.plan_type || null,
      gymId: p?.gym_id || null,
      sessionId: p?.session_id || null,
      subscriptionEndsAt: p?.subscription_ends_at || null,
      leaseEndsAt: p?.lease_ends_at || null,
      rollbackStrikes: strikes,
    }, options);
  }

  if (parsed.missing) {
    return buildResult({
      state: LICENSE_STATES.NO_LICENSE,
      allowAppAccess: false,
      requiresActivation: true,
      reason: 'NO_LICENSE',
      rollbackStrikes: strikes,
    }, options);
  }

  if (parsed.invalid || !p) {
    return buildResult({
      state: LICENSE_STATES.INVALID_SIGNATURE,
      allowAppAccess: false,
      requiresActivation: true,
      reason: parsed.reason || 'INVALID_SIGNATURE',
      rollbackStrikes: strikes,
    }, options);
  }

  const nowMs = toMs(effectiveNowUtc);
  const subEndMs = toMs(p.subscription_ends_at);
  const leaseEndMs = toMs(p.lease_ends_at);

  if (!Number.isFinite(nowMs) || !Number.isFinite(subEndMs) || !Number.isFinite(leaseEndMs)) {
    return buildResult({
      state: LICENSE_STATES.INVALID_SIGNATURE,
      allowAppAccess: false,
      requiresActivation: true,
      reason: 'INVALID_TIMESTAMPS',
      rollbackStrikes: strikes,
    }, options);
  }

  const defaultGrace = PLAN_GRACE_DEFAULTS[p.plan_type] ?? 3;
  const graceDaysTotal = Number.isInteger(p.grace_period_days) && p.grace_period_days >= 0
    ? p.grace_period_days
    : defaultGrace;
  const graceEndMs = subEndMs + graceDaysTotal * MS_PER_DAY;
  const graceEndsAt = new Date(graceEndMs).toISOString();

  const subDiffMs = subEndMs - nowMs;
  const subscriptionDaysRemaining = subDiffMs > 0 ? Math.ceil(subDiffMs / MS_PER_DAY) : 0;
  const leaseDiffMs = leaseEndMs - nowMs;
  const leaseDaysRemaining = leaseDiffMs > 0 ? Math.ceil(leaseDiffMs / MS_PER_DAY) : 0;
  const graceDiffMs = graceEndMs - nowMs;
  const graceDaysRemaining = nowMs <= subEndMs
    ? graceDaysTotal
    : (graceDiffMs > 0 ? Math.ceil(graceDiffMs / MS_PER_DAY) : 0);

  const common = {
    planType: p.plan_type,
    gymId: p.gym_id,
    sessionId: p.session_id,
    subscriptionEndsAt: p.subscription_ends_at,
    graceEndsAt,
    leaseEndsAt: p.lease_ends_at,
    subscriptionDaysRemaining,
    graceDaysRemaining,
    graceDaysTotal,
    leaseDaysRemaining,
    rollbackStrikes: strikes,
  };

  if (p.status === 'suspended') {
    return buildResult({
      ...common,
      state: LICENSE_STATES.SUSPENDED,
      allowAppAccess: false,
      reason: 'SUSPENDED',
    }, options);
  }

  if (p.status === 'frozen') {
    return buildResult({
      ...common,
      state: LICENSE_STATES.FROZEN,
      allowAppAccess: false,
      reason: 'FROZEN',
    }, options);
  }

  if (p.status === 'expired' || nowMs > graceEndMs) {
    return buildResult({
      ...common,
      state: LICENSE_STATES.EXPIRED,
      allowAppAccess: false,
      subscriptionDaysRemaining: 0,
      graceDaysRemaining: 0,
      reason: 'EXPIRED',
    }, options);
  }

  if (nowMs > leaseEndMs) {
    return buildResult({
      ...common,
      state: LICENSE_STATES.LEASE_EXPIRED,
      allowAppAccess: false,
      requiresOnlineSync: true,
      leaseDaysRemaining: 0,
      reason: 'LEASE_EXPIRED',
    }, options);
  }

  if (nowMs > subEndMs) {
    return buildResult({
      ...common,
      state: LICENSE_STATES.GRACE_PERIOD,
      allowAppAccess: true,
      reason: 'GRACE_PERIOD',
      ownerBanner: {
        type: 'grace_period',
        ownerOnly: true,
        daysRemaining: 0,
        graceDaysRemaining,
        graceDaysTotal,
        subscriptionEndsAt: p.subscription_ends_at,
        graceEndsAt,
      },
    }, options);
  }

  if (subscriptionDaysRemaining <= EXPIRING_SOON_DAYS) {
    return buildResult({
      ...common,
      state: LICENSE_STATES.EXPIRING_SOON,
      allowAppAccess: true,
      reason: 'EXPIRING_SOON',
      ownerBanner: {
        type: 'expiring_soon',
        ownerOnly: true,
        daysRemaining: subscriptionDaysRemaining,
        graceDaysRemaining,
        graceDaysTotal,
        subscriptionEndsAt: p.subscription_ends_at,
        graceEndsAt,
      },
    }, options);
  }

  return buildResult({
    ...common,
    state: LICENSE_STATES.ACTIVE,
    allowAppAccess: true,
    reason: 'ACTIVE',
    ownerBanner: null,
  }, options);
}

module.exports = {
  LICENSE_STATES,
  evaluateLicense,
  getOwnerBannerForRole,
  MS_PER_DAY,
};
