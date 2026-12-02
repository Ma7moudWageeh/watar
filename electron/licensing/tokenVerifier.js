'use strict';

const crypto = require('crypto');
const { LEASE_VERSION, getPublicKey } = require('./licenseConfig');

const VALID_STATUSES = new Set(['active', 'frozen', 'suspended', 'expired']);
const VALID_PLANS = new Set(['monthly', 'quarterly', 'yearly', 'custom']);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(v) {
  return typeof v === 'string' && UUID_RE.test(v.trim());
}

function isValidIsoDate(v) {
  if (typeof v !== 'string' || !v.trim()) return false;
  const ms = Date.parse(v);
  return Number.isFinite(ms);
}

function parseSpkiPublicKey(rawKey) {
  const clean = String(rawKey || '').trim();
  if (!clean) {
    throw new Error('Missing Ed25519 verification public key');
  }
  if (clean.includes('BEGIN PUBLIC KEY')) {
    return crypto.createPublicKey({ key: clean, format: 'pem', type: 'spki' });
  }
  const derBytes = Buffer.from(clean, 'base64');
  return crypto.createPublicKey({ key: derBytes, format: 'der', type: 'spki' });
}

function validatePayloadShape(payload, localInstallationId) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, reason: 'MALFORMED_PAYLOAD', error: 'Token payload must be an object' };
  }
  if (payload.ver !== LEASE_VERSION) {
    return { valid: false, reason: 'UNSUPPORTED_VERSION', error: 'Unsupported lease token version' };
  }
  if (!isUuid(payload.gym_id) || !isUuid(payload.session_id) || !isUuid(payload.installation_id)) {
    return { valid: false, reason: 'INVALID_IDENTIFIERS', error: 'Missing or invalid UUID fields in lease payload' };
  }
  if (!VALID_STATUSES.has(payload.status)) {
    return { valid: false, reason: 'INVALID_STATUS', error: 'Invalid license status in lease payload' };
  }
  if (!VALID_PLANS.has(payload.plan_type)) {
    return { valid: false, reason: 'INVALID_PLAN', error: 'Invalid plan_type in lease payload' };
  }
  if (
    !isValidIsoDate(payload.subscription_ends_at) ||
    !isValidIsoDate(payload.lease_ends_at) ||
    !isValidIsoDate(payload.server_utc)
  ) {
    return { valid: false, reason: 'INVALID_TIMESTAMPS', error: 'Invalid ISO timestamps in lease payload' };
  }
  if (
    typeof payload.grace_period_days !== 'number' ||
    !Number.isInteger(payload.grace_period_days) ||
    payload.grace_period_days < 0
  ) {
    return { valid: false, reason: 'INVALID_GRACE_DAYS', error: 'grace_period_days must be a non-negative integer' };
  }
  if (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat) || payload.iat <= 0) {
    return { valid: false, reason: 'INVALID_IAT', error: 'Invalid issued-at (iat) timestamp' };
  }

  if (!localInstallationId || !isUuid(localInstallationId)) {
    return { valid: false, reason: 'MISSING_LOCAL_INSTALLATION_ID', error: 'Local installation_id is invalid or missing' };
  }
  if (payload.installation_id.toLowerCase() !== String(localInstallationId).trim().toLowerCase()) {
    return {
      valid: false,
      reason: 'INSTALLATION_MISMATCH',
      error: 'Lease token is bound to a different installation_id',
    };
  }

  return { valid: true };
}

/**
 * Verifies an Ed25519 lease token emitted by supabase/functions/_shared/signing.ts.
 * Format: "<payload_b64u>.<sig_b64u>" signed over UTF-8 bytes of <payload_b64u>.
 */
function verifyLeaseToken(token, localInstallationId, options = {}) {
  if (typeof token !== 'string' || !token.trim()) {
    return { valid: false, reason: 'MISSING_TOKEN', error: 'Lease token is missing' };
  }

  const parts = token.trim().split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, reason: 'MALFORMED_TOKEN', error: 'Token must have <payload>.<signature> structure' };
  }

  const [payloadB64u, sigB64u] = parts;

  let sigBuffer;
  try {
    sigBuffer = Buffer.from(sigB64u, 'base64url');
  } catch {
    return { valid: false, reason: 'INVALID_SIGNATURE_ENCODING', error: 'Failed to decode signature' };
  }

  if (sigBuffer.length !== 64) {
    return { valid: false, reason: 'INVALID_SIGNATURE_LENGTH', error: 'Ed25519 signature must be 64 bytes' };
  }

  let publicKeyObj;
  try {
    publicKeyObj = parseSpkiPublicKey(getPublicKey(options.publicKey));
  } catch (err) {
    return { valid: false, reason: 'INVALID_PUBLIC_KEY', error: err.message };
  }

  let verified = false;
  try {
    verified = crypto.verify(null, Buffer.from(payloadB64u, 'utf8'), publicKeyObj, sigBuffer);
  } catch {
    verified = false;
  }

  if (!verified) {
    return { valid: false, reason: 'INVALID_SIGNATURE', error: 'Ed25519 signature verification failed' };
  }

  let payload;
  try {
    const jsonText = Buffer.from(payloadB64u, 'base64url').toString('utf8');
    payload = JSON.parse(jsonText);
  } catch {
    return { valid: false, reason: 'MALFORMED_PAYLOAD', error: 'Failed to parse payload JSON' };
  }

  const shapeCheck = validatePayloadShape(payload, localInstallationId);
  if (!shapeCheck.valid) {
    return shapeCheck;
  }

  return {
    valid: true,
    payload,
    signature: sigB64u,
  };
}

module.exports = {
  verifyLeaseToken,
  validatePayloadShape,
  parseSpkiPublicKey,
  isUuid,
};
