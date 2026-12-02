'use strict';

/**
 * Central Stage 2 licensing constants & public verification key configuration.
 * NEVER place private signing keys in client code.
 */
const DEFAULT_PUBLIC_KEY_SPKI_PEM = (
  process.env.GYMPRO_LICENSE_PUBLIC_KEY ||
  [
    '-----BEGIN PUBLIC KEY-----',
    'MCowBQYDK2VwAyEAGcu5G4EsHMKxgWbCYBKI2CT1axXW0eTuwM4Wb8JgHHI=',
    '-----END PUBLIC KEY-----',
  ].join('\n')
).trim();

const REGISTRY_KEY_PATH = 'HKCU\\Software\\GymPro\\Vault';
const REGISTRY_VALUE_NAME = 'VaultBlob';

const LEASE_VERSION = 1;
const OFFLINE_LEASE_DAYS = 14;
const EXPIRING_SOON_DAYS = 5;

const CLOCK_SYNC_TOLERANCE_MS = 30 * 60 * 1000;
const CLOCK_ROLLBACK_THRESHOLD_MS = 5 * 60 * 1000;
const MAX_OFFLINE_STRIKES = 2;

const PLAN_GRACE_DEFAULTS = Object.freeze({
  monthly: 3,
  quarterly: 7,
  yearly: 14,
  custom: 3,
});

function getPublicKey(overrideKey) {
  const key = overrideKey !== undefined ? overrideKey : DEFAULT_PUBLIC_KEY_SPKI_PEM;
  return typeof key === 'string' ? key.trim() : '';
}

module.exports = {
  DEFAULT_PUBLIC_KEY_SPKI_PEM,
  REGISTRY_KEY_PATH,
  REGISTRY_VALUE_NAME,
  LEASE_VERSION,
  OFFLINE_LEASE_DAYS,
  EXPIRING_SOON_DAYS,
  CLOCK_SYNC_TOLERANCE_MS,
  CLOCK_ROLLBACK_THRESHOLD_MS,
  MAX_OFFLINE_STRIKES,
  PLAN_GRACE_DEFAULTS,
  getPublicKey,
};
