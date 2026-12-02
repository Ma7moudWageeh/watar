export type LicenseStatus = 'active' | 'frozen' | 'suspended' | 'expired';
export type PlanType = 'monthly' | 'quarterly' | 'yearly' | 'custom';

export const LEASE_DAYS = 14;
const MS_PER_DAY = 86_400_000;

export interface LicenseLeasePayload {
  ver: 1;
  gym_id: string;
  session_id: string;
  installation_id: string;
  status: LicenseStatus;
  plan_type: PlanType;
  subscription_ends_at: string;
  grace_period_days: number;
  lease_ends_at: string;
  server_utc: string;
  iat: number;
}

export interface SignedLeaseResult {
  token: string;
  payload: LicenseLeasePayload;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64ToBytes(b64: string): Uint8Array {
  const clean = b64
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

let cachedPrivateKeyRaw: string | null = null;
let cachedCryptoKey: CryptoKey | null = null;

async function importEd25519PrivateKey(rawKey?: string): Promise<CryptoKey> {
  const secret = (rawKey || Deno.env.get('LICENSE_ED25519_PRIVATE_KEY') || '').trim();
  if (!secret) {
    throw new Error('Missing LICENSE_ED25519_PRIVATE_KEY secret');
  }
  if (cachedCryptoKey && cachedPrivateKeyRaw === secret) {
    return cachedCryptoKey;
  }

  const pkcs8Bytes = base64ToBytes(secret);
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pkcs8Bytes,
    { name: 'Ed25519' },
    false,
    ['sign'],
  );

  cachedPrivateKeyRaw = secret;
  cachedCryptoKey = key;
  return key;
}

export function deriveEffectiveStatus(
  status: string,
  subscriptionEndsAt: string,
  gracePeriodDays: number,
  nowMs: number,
): LicenseStatus {
  if (status === 'frozen' || status === 'suspended' || status === 'expired') {
    return status;
  }
  const subEndMs = Date.parse(subscriptionEndsAt);
  const graceMs = Math.max(0, Number(gracePeriodDays) || 0) * MS_PER_DAY;
  if (!Number.isFinite(subEndMs) || nowMs > subEndMs + graceMs) {
    return 'expired';
  }
  return 'active';
}

export function buildLeasePayload(input: {
  gym_id: string;
  session_id: string;
  installation_id: string;
  status: string;
  plan_type: string;
  subscription_ends_at: string;
  grace_period_days: number;
  nowMs?: number;
}): LicenseLeasePayload {
  const nowMs = input.nowMs ?? Date.now();
  const effectiveStatus = deriveEffectiveStatus(
    input.status,
    input.subscription_ends_at,
    input.grace_period_days,
    nowMs,
  );

  const serverUtc = new Date(nowMs).toISOString();
  const leaseEndsAt = new Date(nowMs + LEASE_DAYS * MS_PER_DAY).toISOString();

  return {
    ver: 1,
    gym_id: input.gym_id,
    session_id: input.session_id,
    installation_id: input.installation_id,
    status: effectiveStatus,
    plan_type: (input.plan_type as PlanType) || 'monthly',
    subscription_ends_at: new Date(input.subscription_ends_at).toISOString(),
    grace_period_days: Math.max(0, Number(input.grace_period_days) || 0),
    lease_ends_at: leaseEndsAt,
    server_utc: serverUtc,
    iat: Math.floor(nowMs / 1000),
  };
}

export async function signLeasePayload(
  payload: LicenseLeasePayload,
  privateKeyRaw?: string,
): Promise<SignedLeaseResult> {
  const key = await importEd25519PrivateKey(privateKeyRaw);
  const encoder = new TextEncoder();
  const payloadJson = JSON.stringify(payload);
  const payloadB64u = bytesToBase64Url(encoder.encode(payloadJson));
  const sigBuffer = await crypto.subtle.sign('Ed25519', key, encoder.encode(payloadB64u));
  const sigB64u = bytesToBase64Url(new Uint8Array(sigBuffer));

  return {
    token: `${payloadB64u}.${sigB64u}`,
    payload,
  };
}
