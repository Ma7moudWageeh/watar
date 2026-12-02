'use strict';

/**
 * Central Stage 2 licensing constants, Supabase endpoint configuration,
 * and public Ed25519 verification key configuration.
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

const DEFAULT_SUPABASE_URL = '';
const DEFAULT_SUPABASE_ANON_KEY = '';

const REGISTRY_KEY_PATH = 'HKCU\\Software\\GymPro\\Vault';
const REGISTRY_VALUE_NAME = 'VaultBlob';

const LEASE_VERSION = 1;
const OFFLINE_LEASE_DAYS = 14;
const EXPIRING_SOON_DAYS = 5;

const CLOCK_SYNC_TOLERANCE_MS = 30 * 60 * 1000;
const CLOCK_ROLLBACK_THRESHOLD_MS = 5 * 60 * 1000;
const MAX_OFFLINE_STRIKES = 2;

const LICENSE_API_TIMEOUT_MS = 10_000;
const CLOCK_TICK_INTERVAL_MS = 5 * 60 * 1000;
const HEARTBEAT_INTERVAL_MS = 6 * 60 * 60 * 1000;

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

function getSupabaseConfig(override = {}) {
  const url = String(
    override.supabaseUrl !== undefined
      ? override.supabaseUrl
      : (process.env.GYMPRO_SUPABASE_URL || process.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL),
  ).trim().replace(/\/+$/, '');

  const anonKey = String(
    override.supabaseAnonKey !== undefined
      ? override.supabaseAnonKey
      : (process.env.GYMPRO_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY),
  ).trim();

  return { url, anonKey };
}

module.exports = {
  DEFAULT_PUBLIC_KEY_SPKI_PEM,
  DEFAULT_SUPABASE_URL,
  DEFAULT_SUPABASE_ANON_KEY,
  REGISTRY_KEY_PATH,
  REGISTRY_VALUE_NAME,
  LEASE_VERSION,
  OFFLINE_LEASE_DAYS,
  EXPIRING_SOON_DAYS,
  CLOCK_SYNC_TOLERANCE_MS,
  CLOCK_ROLLBACK_THRESHOLD_MS,
  MAX_OFFLINE_STRIKES,
  LICENSE_API_TIMEOUT_MS,
  CLOCK_TICK_INTERVAL_MS,
  HEARTBEAT_INTERVAL_MS,
  PLAN_GRACE_DEFAULTS,
  getPublicKey,
  getSupabaseConfig,
};
