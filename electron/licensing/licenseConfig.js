'use strict';

/**
 * Central Stage 2 licensing constants, Supabase endpoint configuration,
 * and public Ed25519 verification key configuration.
 * NEVER place private signing keys in client code.
 */
const DEFAULT_PUBLIC_KEY_SPKI_PEM = (
  process.env.WATAR_LICENSE_PUBLIC_KEY ||
  process.env.GYMPRO_LICENSE_PUBLIC_KEY ||
  [
    '-----BEGIN PUBLIC KEY-----',
    'MCowBQYDK2VwAyEAslyxKfSB72dCVho2l76YWVPW39FmoRpPi3SIqyf7bFE=',
    '-----END PUBLIC KEY-----',
  ].join('\n')
).trim();

const DEFAULT_SUPABASE_URL = 'https://sairervispwruyljyfmo.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNhaXJlcnZpc3B3cnV5bGp5Zm1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyNDc2NTQsImV4cCI6MjExMTgyMzY1NH0.cuVmI6NDz3dDVhahfVjH0rq13mob5OAF1ufBVptrA7M';

const REGISTRY_KEY_PATH = 'HKCU\\Software\\Watar\\Vault';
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
      : (process.env.WATAR_SUPABASE_URL || process.env.GYMPRO_SUPABASE_URL || process.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL),
  ).trim().replace(/\/+$/, '');

  const anonKey = String(
    override.supabaseAnonKey !== undefined
      ? override.supabaseAnonKey
      : (process.env.WATAR_SUPABASE_ANON_KEY || process.env.GYMPRO_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY),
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
