import { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { getAnonClient, getServiceClient, isUuid } from '../_shared/supabase.ts';
import { BroadcastTarget, sendBroadcastBatch } from '../_shared/telegram.ts';

const MS_PER_DAY = 86_400_000;
const EXPIRING_SOON_DAYS = 5;
const SILENT_OFFLINE_DAYS = 10;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function apiResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function ok(data: unknown, status = 200): Response {
  return apiResponse({ ok: true, data }, status);
}

function fail(error: string, status = 400): Response {
  return apiResponse({ ok: false, error }, status);
}

function computeEffectiveStatus(
  status: string,
  subscriptionEndsAt: string | null,
  gracePeriodDays: number,
  nowMs: number,
): string {
  if (status === 'frozen' || status === 'suspended' || status === 'expired') {
    return status;
  }
  const endsMs = subscriptionEndsAt ? Date.parse(subscriptionEndsAt) : NaN;
  if (!Number.isFinite(endsMs)) return status || 'expired';
  const graceMs = Math.max(0, Number(gracePeriodDays) || 0) * MS_PER_DAY;
  if (endsMs + graceMs < nowMs) {
    return 'expired';
  }
  return 'active';
}

function computeTransfersUsed(
  transfersUsedCount: number,
  transferWindowStart: string | null,
  nowMs: number,
): number {
  if (!transferWindowStart) return 0;
  const startMs = Date.parse(transferWindowStart);
  if (!Number.isFinite(startMs)) return 0;
  if (startMs <= nowMs - 30 * MS_PER_DAY) return 0;
  return Math.max(0, Number(transfersUsedCount) || 0);
}

async function fetchAuthEmailMap(supabase: SupabaseClient): Promise<Map<string, string>> {
  const emailMap = new Map<string, string>();
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) {
      throw new Error(`Failed to list auth users: ${error.message}`);
    }
    const users = data?.users || [];
    for (const u of users) {
      if (u.id && u.email) {
        emailMap.set(u.id, u.email);
      }
    }
    if (users.length < perPage) break;
    page++;
  }

  return emailMap;
}

interface EnrichedGymRow {
  gym_id: string;
  auth_user_id: string | null;
  email: string;
  name: string;
  owner_name: string;
  phone: string;
  telegram_chat_id: string | null;
  telegram_linked_at: string | null;
  telegram_linked: boolean;
  notes: string;
  created_at: string;
  license: {
    id: string;
    plan_type: string;
    status: string;
    effective_status: string;
    in_grace: boolean;
    expiring_soon: boolean;
    days_remaining: number | null;
    starts_at: string;
    subscription_ends_at: string;
    grace_period_days: number;
    frozen_at: string | null;
    max_transfers_per_month: number;
    transfers_used_count: number;
    transfer_window_start: string | null;
    updated_at: string;
  } | null;
  active_session: {
    id: string;
    installation_id: string;
    device_label: string;
    last_heartbeat_at: string;
    last_app_version: string;
    created_at: string;
  } | null;
  silent_offline_10d: boolean;
  days_since_heartbeat: number | null;
}

async function handleListGyms(
  supabase: SupabaseClient,
  payload: Record<string, unknown>,
): Promise<Response> {
  const query = String(payload.query || '').trim().toLowerCase();
  const statusFilter = String(payload.status || 'all').trim().toLowerCase();
  const nowMs = Date.now();

  const [gymsRes, licensesRes, sessionsRes, emailMap] = await Promise.all([
    supabase
      .from('gyms')
      .select('id, auth_user_id, name, owner_name, phone, telegram_chat_id, telegram_linked_at, notes, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('licenses')
      .select('id, gym_id, plan_type, status, starts_at, subscription_ends_at, grace_period_days, frozen_at, max_transfers_per_month, transfers_used_count, transfer_window_start, updated_at'),
    supabase
      .from('sessions')
      .select('id, gym_id, installation_id, device_label, is_active, last_heartbeat_at, last_app_version, created_at')
      .eq('is_active', true),
    fetchAuthEmailMap(supabase),
  ]);

  if (gymsRes.error) return fail(gymsRes.error.message, 500);
  if (licensesRes.error) return fail(licensesRes.error.message, 500);
  if (sessionsRes.error) return fail(sessionsRes.error.message, 500);

  const licenseByGym = new Map<string, Record<string, unknown>>();
  for (const lic of licensesRes.data || []) {
    licenseByGym.set(lic.gym_id, lic);
  }

  const sessionByGym = new Map<string, Record<string, unknown>>();
  for (const sess of sessionsRes.data || []) {
    sessionByGym.set(sess.gym_id, sess);
  }

  const enriched: EnrichedGymRow[] = (gymsRes.data || []).map((g) => {
    const email = g.auth_user_id ? (emailMap.get(g.auth_user_id) || '') : '';
    const lic = licenseByGym.get(g.id) as Record<string, unknown> | undefined;
    const sess = sessionByGym.get(g.id) as Record<string, unknown> | undefined;
    const telegramLinked = Boolean(g.telegram_chat_id && String(g.telegram_chat_id).trim() !== '');

    let licenseObj: EnrichedGymRow['license'] = null;
    if (lic) {
      const rawStatus = String(lic.status || 'active');
      const endsAt = String(lic.subscription_ends_at || '');
      const graceDays = Number(lic.grace_period_days ?? 0);
      const effectiveStatus = computeEffectiveStatus(rawStatus, endsAt, graceDays, nowMs);
      const endsMs = Date.parse(endsAt);
      const graceMs = Math.max(0, graceDays) * MS_PER_DAY;
      const inGrace =
        rawStatus === 'active' &&
        Number.isFinite(endsMs) &&
        endsMs < nowMs &&
        endsMs + graceMs >= nowMs;
      const daysRemaining = Number.isFinite(endsMs)
        ? Math.ceil((endsMs - nowMs) / MS_PER_DAY)
        : null;
      const expiringSoon =
        effectiveStatus === 'active' &&
        Number.isFinite(endsMs) &&
        endsMs <= nowMs + EXPIRING_SOON_DAYS * MS_PER_DAY;

      licenseObj = {
        id: String(lic.id),
        plan_type: String(lic.plan_type),
        status: rawStatus,
        effective_status: effectiveStatus,
        in_grace: inGrace,
        expiring_soon: expiringSoon,
        days_remaining: daysRemaining,
        starts_at: String(lic.starts_at),
        subscription_ends_at: endsAt,
        grace_period_days: graceDays,
        frozen_at: lic.frozen_at ? String(lic.frozen_at) : null,
        max_transfers_per_month: Number(lic.max_transfers_per_month ?? 2),
        transfers_used_count: computeTransfersUsed(
          Number(lic.transfers_used_count ?? 0),
          lic.transfer_window_start ? String(lic.transfer_window_start) : null,
          nowMs,
        ),
        transfer_window_start: lic.transfer_window_start ? String(lic.transfer_window_start) : null,
        updated_at: String(lic.updated_at),
      };
    }

    let activeSessionObj: EnrichedGymRow['active_session'] = null;
    let daysSinceHeartbeat: number | null = null;
    let silentOffline10d = false;

    if (sess) {
      const hbIso = String(sess.last_heartbeat_at || '');
      const hbMs = Date.parse(hbIso);
      if (Number.isFinite(hbMs)) {
        daysSinceHeartbeat = Math.max(0, Math.floor((nowMs - hbMs) / MS_PER_DAY));
        if (
          licenseObj?.effective_status === 'active' &&
          nowMs - hbMs >= SILENT_OFFLINE_DAYS * MS_PER_DAY
        ) {
          silentOffline10d = true;
        }
      }
      activeSessionObj = {
        id: String(sess.id),
        installation_id: String(sess.installation_id),
        device_label: String(sess.device_label || ''),
        last_heartbeat_at: hbIso,
        last_app_version: String(sess.last_app_version || ''),
        created_at: String(sess.created_at),
      };
    }

    return {
      gym_id: g.id,
      auth_user_id: g.auth_user_id,
      email,
      name: g.name,
      owner_name: g.owner_name || '',
      phone: g.phone || '',
      telegram_chat_id: g.telegram_chat_id || null,
      telegram_linked_at: g.telegram_linked_at || null,
      telegram_linked: telegramLinked,
      notes: g.notes || '',
      created_at: g.created_at,
      license: licenseObj,
      active_session: activeSessionObj,
      silent_offline_10d: silentOffline10d,
      days_since_heartbeat: daysSinceHeartbeat,
    };
  });

  const filtered = enriched.filter((item) => {
    if (query) {
      const hay = [
        item.name,
        item.owner_name,
        item.email,
        item.phone,
        item.gym_id,
        item.active_session?.device_label || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(query)) return false;
    }

    const eff = item.license?.effective_status || 'none';
    switch (statusFilter) {
      case '':
      case 'all':
        return true;
      case 'active':
        return eff === 'active';
      case 'expiring_soon':
        return Boolean(item.license?.expiring_soon);
      case 'frozen':
        return eff === 'frozen';
      case 'suspended':
        return eff === 'suspended';
      case 'expired':
        return eff === 'expired';
      case 'telegram_linked':
        return item.telegram_linked;
      case 'attention':
        return Boolean(item.license?.expiring_soon || item.silent_offline_10d);
      default:
        return true;
    }
  });

  return ok({
    items: filtered,
    total_count: filtered.length,
    server_utc: new Date(nowMs).toISOString(),
  });
}

async function handleGetGymDetail(
  supabase: SupabaseClient,
  payload: Record<string, unknown>,
): Promise<Response> {
  const gymId = String(payload.gym_id || '').trim();
  if (!isUuid(gymId)) {
    return fail('Valid gym_id is required', 400);
  }

  const [overviewRes, sessionsRes, logsRes] = await Promise.all([
    supabase.rpc('get_gym_overview', { p_gym_id: gymId }),
    supabase
      .from('sessions')
      .select('id, gym_id, installation_id, device_label, is_active, last_heartbeat_at, last_app_version, created_at')
      .eq('gym_id', gymId)
      .order('is_active', { ascending: false })
      .order('last_heartbeat_at', { ascending: false })
      .limit(20),
    supabase
      .from('audit_logs')
      .select('id, gym_id, event_type, actor, metadata, created_at')
      .eq('gym_id', gymId)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  if (overviewRes.error) return fail(overviewRes.error.message, 500);
  if (!overviewRes.data) return fail('Gym not found', 404);
  if (sessionsRes.error) return fail(sessionsRes.error.message, 500);
  if (logsRes.error) return fail(logsRes.error.message, 500);

  const overview = overviewRes.data as Record<string, unknown>;
  const nowMs = Date.now();
  const lic = overview.license as Record<string, unknown> | null;
  let enrichedLicense = lic;
  if (lic) {
    const endsMs = Date.parse(String(lic.subscription_ends_at || ''));
    const daysRemaining = Number.isFinite(endsMs) ? Math.ceil((endsMs - nowMs) / MS_PER_DAY) : null;
    const expiringSoon =
      lic.effective_status === 'active' &&
      Number.isFinite(endsMs) &&
      endsMs <= nowMs + EXPIRING_SOON_DAYS * MS_PER_DAY;
    enrichedLicense = {
      ...lic,
      days_remaining: daysRemaining,
      expiring_soon: expiringSoon,
    };
  }

  const telegramLinked = Boolean(
    overview.telegram_chat_id && String(overview.telegram_chat_id).trim() !== '',
  );

  return ok({
    gym: {
      ...overview,
      license: enrichedLicense,
      telegram_linked: telegramLinked,
    },
    license: enrichedLicense,
    active_session: overview.active_session || null,
    sessions: sessionsRes.data || [],
    audit_logs: logsRes.data || [],
    server_utc: new Date(nowMs).toISOString(),
  });
}

function normalizePlanType(rawPlan: string): 'monthly' | 'quarterly' | 'yearly' | 'custom' {
  const clean = rawPlan.trim().toLowerCase();
  if (clean === 'monthly' || clean === 'quarterly' || clean === 'yearly' || clean === 'custom') {
    return clean;
  }
  if (clean === 'semi_annual' || clean === 'semi-annual' || clean === 'semiannual') {
    return 'custom';
  }
  return 'custom';
}

async function handleCreateGym(
  supabase: SupabaseClient,
  payload: Record<string, unknown>,
  actor: string,
): Promise<Response> {
  const name = String(payload.name || '').trim();
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');
  const contact = String(payload.contact ?? payload.phone ?? '').trim();
  const ownerName = String(payload.owner_name || '').trim();
  const notes = String(payload.notes || '').trim();
  const rawPlanType = String(payload.plan_type || 'monthly').trim().toLowerCase();
  const planType = normalizePlanType(rawPlanType);

  const durationDays = Number(payload.duration_days);
  const gracePeriodDays = Number(payload.grace_period_days);

  if (name.length < 2) return fail('Gym name must be at least 2 characters', 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Valid owner email is required', 400);
  if (password.length < 8) return fail('Password must be at least 8 characters', 400);
  if (!Number.isInteger(durationDays) || durationDays <= 0 || durationDays > 3650) {
    return fail('Duration days must be a whole number between 1 and 3650', 400);
  }
  if (!Number.isInteger(gracePeriodDays) || gracePeriodDays < 0 || gracePeriodDays > 365) {
    return fail('Grace period days must be a whole number between 0 and 365', 400);
  }

  const { data: userData, error: createUserErr } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { gym_name: name, owner_name: ownerName },
  });

  if (createUserErr || !userData?.user?.id) {
    return fail(createUserErr?.message || 'Failed to create auth account', 400);
  }

  const createdUserId = userData.user.id;

  const { data: overview, error: rpcErr } = await supabase.rpc('admin_create_gym_license', {
    p_auth_user_id: createdUserId,
    p_name: name,
    p_owner_name: ownerName,
    p_phone: contact,
    p_plan_type: planType,
    p_duration_days: durationDays,
    p_grace_period_days: gracePeriodDays,
    p_notes: notes,
    p_actor: actor,
  });

  if (rpcErr || !overview) {
    // Immediate rollback so no orphan Auth user remains
    await supabase.auth.admin.deleteUser(createdUserId);
    return fail(rpcErr?.message || 'Failed to create gym license record', 400);
  }

  return ok(
    {
      gym: overview,
      license: (overview as Record<string, unknown>).license || null,
      credentials: {
        email,
        password,
      },
      duration_days: durationDays,
      grace_period_days: gracePeriodDays,
      requested_plan: rawPlanType,
    },
    201,
  );
}

async function handleResetPassword(
  supabase: SupabaseClient,
  payload: Record<string, unknown>,
  actor: string,
): Promise<Response> {
  const gymId = String(payload.gym_id || '').trim();
  const newPassword = String(payload.new_password || '');

  if (!isUuid(gymId)) return fail('Valid gym_id is required', 400);
  if (newPassword.length < 8) return fail('New password must be at least 8 characters', 400);

  const { data: gymRow, error: gymErr } = await supabase
    .from('gyms')
    .select('id, name, auth_user_id')
    .eq('id', gymId)
    .maybeSingle();

  if (gymErr) return fail(gymErr.message, 500);
  if (!gymRow) return fail('Gym not found', 404);
  if (!gymRow.auth_user_id) return fail('Gym has no linked auth user', 400);

  const { data: updatedUser, error: updateErr } = await supabase.auth.admin.updateUserById(
    gymRow.auth_user_id,
    { password: newPassword },
  );

  if (updateErr) {
    return fail(updateErr.message, 400);
  }

  await supabase.from('audit_logs').insert({
    gym_id: gymId,
    event_type: 'password_reset',
    actor,
    metadata: {
      auth_user_id: gymRow.auth_user_id,
      source: 'watar_admin_pwa',
    },
  });

  return ok({
    gym_id: gymId,
    email: updatedUser?.user?.email || '',
    updated: true,
  });
}

async function handleBroadcastPreview(
  supabase: SupabaseClient,
  payload: Record<string, unknown>,
): Promise<Response> {
  const filter = String(payload.filter || 'all').trim().toLowerCase();
  const allowed = new Set(['all', 'active', 'expiring_soon', 'frozen', 'suspended']);
  if (!allowed.has(filter)) {
    return fail('Invalid broadcast filter', 400);
  }

  const { data, error } = await supabase.rpc('admin_get_broadcast_targets', {
    p_filter: filter,
  });

  if (error || !data) {
    return fail(error?.message || 'Failed to compute broadcast targets', 500);
  }

  const linkedCount = Number(data.linked_count ?? 0);
  const unlinkedCount = Number(data.unlinked_count ?? 0);
  const totalCount = Number(data.total_matching ?? linkedCount + unlinkedCount);

  return ok({
    filter,
    linkedCount,
    unlinkedCount,
    totalCount,
  });
}

async function handleBroadcastSend(
  supabase: SupabaseClient,
  payload: Record<string, unknown>,
  actor: string,
): Promise<Response> {
  const filter = String(payload.filter || 'all').trim().toLowerCase();
  const message = String(payload.message || '').trim();
  const allowed = new Set(['all', 'active', 'expiring_soon', 'frozen', 'suspended']);

  if (!allowed.has(filter)) {
    return fail('Invalid broadcast filter', 400);
  }
  if (!message) {
    return fail('Broadcast message cannot be empty', 400);
  }

  const { data: targetData, error: targetErr } = await supabase.rpc('admin_get_broadcast_targets', {
    p_filter: filter,
  });

  if (targetErr || !targetData) {
    return fail(targetErr?.message || 'Failed to load broadcast targets', 500);
  }

  const targets = (targetData.targets || []) as BroadcastTarget[];
  const skippedUnlinked = Number(targetData.unlinked_count ?? 0);
  const totalMatching = Number(targetData.total_matching ?? targets.length + skippedUnlinked);

  if (targets.length === 0) {
    return ok({
      delivered: 0,
      failed: 0,
      skippedUnlinked,
      failures: [],
      totalMatching,
    });
  }

  const batchResult = await sendBroadcastBatch({
    targets,
    text: message,
    delayMs: 50,
  });

  await supabase.from('audit_logs').insert({
    gym_id: null,
    event_type: 'broadcast',
    actor,
    metadata: {
      filter,
      total_matching: totalMatching,
      linked_count: targets.length,
      unlinked_count: skippedUnlinked,
      delivered: batchResult.delivered,
      failed: batchResult.failed,
      failures: batchResult.failures.slice(0, 50),
      message_preview: message.slice(0, 500),
      source: 'watar_admin_pwa',
    },
  });

  return ok({
    delivered: batchResult.delivered,
    failed: batchResult.failed,
    skippedUnlinked,
    failures: batchResult.failures,
    totalMatching,
  });
}

async function handleGetLogs(
  supabase: SupabaseClient,
  payload: Record<string, unknown>,
): Promise<Response> {
  const eventType = String(payload.event_type || '').trim();
  const query = String(payload.query || '').trim().toLowerCase();
  const rawLimit = Number(payload.limit ?? 100);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(1, Math.floor(rawLimit)), 500) : 100;

  let dbQuery = supabase
    .from('audit_logs')
    .select('id, gym_id, event_type, actor, metadata, created_at, gyms(name)')
    .order('created_at', { ascending: false })
    .limit(query ? Math.min(limit * 3, 500) : limit);

  if (eventType && eventType !== 'all') {
    dbQuery = dbQuery.eq('event_type', eventType);
  }

  const { data, error } = await dbQuery;
  if (error) return fail(error.message, 500);

  const normalized = (data || []).map((row) => {
    const rel = row.gyms as unknown;
    const gymName = Array.isArray(rel)
      ? (rel[0]?.name || null)
      : ((rel as { name?: string } | null)?.name || null);
    return {
      id: row.id,
      gym_id: row.gym_id,
      gym_name: gymName,
      event_type: row.event_type,
      actor: row.actor,
      metadata: row.metadata || {},
      created_at: row.created_at,
    };
  });

  const filtered = query
    ? normalized.filter((item) => {
        const hay = [
          item.event_type,
          item.actor,
          item.gym_name || '',
          item.gym_id || '',
          JSON.stringify(item.metadata || {}),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(query);
      }).slice(0, limit)
    : normalized;

  return ok({
    items: filtered,
    total_count: filtered.length,
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return fail('Method not allowed', 405);
  }

  const configuredAdminEmail = (Deno.env.get('ADMIN_EMAIL') || '').trim().toLowerCase();
  if (!configuredAdminEmail) {
    return fail('Server misconfiguration: ADMIN_EMAIL secret is not set', 500);
  }

  const authHeader = (req.headers.get('authorization') || '').trim();
  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    return fail('Unauthorized: missing bearer token', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return fail('Unauthorized: empty bearer token', 401);
  }

  let authClient: SupabaseClient;
  try {
    authClient = getAnonClient();
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Auth client init failed', 500);
  }

  const { data: authData, error: authErr } = await authClient.auth.getUser(token);
  if (authErr || !authData?.user?.email) {
    return fail('Unauthorized: invalid or expired session token', 401);
  }

  const callerEmail = authData.user.email.trim().toLowerCase();
  if (callerEmail !== configuredAdminEmail) {
    return fail('Forbidden: authorized WATAR Admin account required', 403);
  }

  let supabase: SupabaseClient;
  try {
    supabase = getServiceClient();
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Service client init failed', 500);
  }

  let body: { action?: unknown; payload?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail('Invalid JSON request body', 400);
  }

  const action = String(body?.action || '').trim();
  const payload =
    body?.payload && typeof body.payload === 'object' && !Array.isArray(body.payload)
      ? (body.payload as Record<string, unknown>)
      : {};
  const actor = `web_admin:${callerEmail}`;

  try {
    switch (action) {
      case 'verify_admin':
        return ok({ email: authData.user.email, role: 'admin' });

      case 'get_stats': {
        const { data, error } = await supabase.rpc('admin_get_stats');
        if (error || !data) {
          return fail(error?.message || 'Failed to load stats', 500);
        }
        return ok(data);
      }

      case 'list_gyms':
        return await handleListGyms(supabase, payload);

      case 'get_gym_detail':
        return await handleGetGymDetail(supabase, payload);

      case 'create_gym':
        return await handleCreateGym(supabase, payload, actor);

      case 'extend_license': {
        const gymId = String(payload.gym_id || '').trim();
        const days = Number(payload.days);
        const planType = payload.plan_type ? normalizePlanType(String(payload.plan_type)) : null;
        if (!isUuid(gymId)) return fail('Valid gym_id is required', 400);
        if (!Number.isInteger(days) || days <= 0 || days > 3650) {
          return fail('Days must be a whole number between 1 and 3650', 400);
        }
        const { data, error } = await supabase.rpc('admin_extend_license', {
          p_gym_id: gymId,
          p_days: days,
          p_plan_type: planType,
          p_actor: actor,
        });
        if (error || !data) return fail(error?.message || 'Failed to extend license', 400);
        return ok(data);
      }

      case 'set_grace_period': {
        const gymId = String(payload.gym_id || '').trim();
        const graceDays = Number(payload.grace_period_days ?? payload.grace_days);
        if (!isUuid(gymId)) return fail('Valid gym_id is required', 400);
        if (!Number.isInteger(graceDays) || graceDays < 0 || graceDays > 365) {
          return fail('Grace period days must be a whole number between 0 and 365', 400);
        }
        const { data, error } = await supabase.rpc('admin_set_grace_period', {
          p_gym_id: gymId,
          p_grace_days: graceDays,
          p_actor: actor,
        });
        if (error || !data) return fail(error?.message || 'Failed to update grace period', 400);
        return ok(data);
      }

      case 'freeze_license': {
        const gymId = String(payload.gym_id || '').trim();
        if (!isUuid(gymId)) return fail('Valid gym_id is required', 400);
        const { data, error } = await supabase.rpc('admin_freeze_license', {
          p_gym_id: gymId,
          p_actor: actor,
        });
        if (error || !data) return fail(error?.message || 'Failed to freeze license', 400);
        return ok(data);
      }

      case 'unfreeze_license': {
        const gymId = String(payload.gym_id || '').trim();
        if (!isUuid(gymId)) return fail('Valid gym_id is required', 400);
        const { data, error } = await supabase.rpc('admin_unfreeze_license', {
          p_gym_id: gymId,
          p_actor: actor,
        });
        if (error || !data) return fail(error?.message || 'Failed to unfreeze license', 400);
        return ok(data);
      }

      case 'set_status': {
        const gymId = String(payload.gym_id || '').trim();
        const status = String(payload.status || '').trim().toLowerCase();
        if (!isUuid(gymId)) return fail('Valid gym_id is required', 400);
        if (!['active', 'suspended', 'expired'].includes(status)) {
          return fail('Status must be active, suspended, or expired', 400);
        }
        const { data, error } = await supabase.rpc('admin_set_status', {
          p_gym_id: gymId,
          p_status: status,
          p_actor: actor,
        });
        if (error || !data) return fail(error?.message || 'Failed to update status', 400);
        return ok(data);
      }

      case 'unlink_session': {
        const gymId = String(payload.gym_id || '').trim();
        if (!isUuid(gymId)) return fail('Valid gym_id is required', 400);
        const { data, error } = await supabase.rpc('admin_unlink_session', {
          p_gym_id: gymId,
          p_actor: actor,
        });
        if (error || !data) return fail(error?.message || 'Failed to unlink session', 400);
        return ok(data);
      }

      case 'reset_transfers': {
        const gymId = String(payload.gym_id || '').trim();
        if (!isUuid(gymId)) return fail('Valid gym_id is required', 400);
        const { data, error } = await supabase.rpc('admin_reset_transfers', {
          p_gym_id: gymId,
          p_actor: actor,
        });
        if (error || !data) return fail(error?.message || 'Failed to reset transfers', 400);
        return ok(data);
      }

      case 'reset_password':
        return await handleResetPassword(supabase, payload, actor);

      case 'broadcast_preview':
        return await handleBroadcastPreview(supabase, payload);

      case 'broadcast_send':
        return await handleBroadcastSend(supabase, payload, actor);

      case 'get_logs':
        return await handleGetLogs(supabase, payload);

      default:
        return fail(`Unknown action: ${action || '(empty)'}`, 400);
    }
  } catch (err) {
    console.error(`[admin-api] Action "${action}" error:`, err);
    return fail(err instanceof Error ? err.message : 'Internal server error', 500);
  }
});
