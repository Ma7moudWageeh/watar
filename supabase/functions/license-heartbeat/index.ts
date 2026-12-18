import { getServiceClient, jsonResponse, isUuid } from '../_shared/supabase.ts';
import { buildLeasePayload, signLeasePayload, deriveEffectiveStatus } from '../_shared/signing.ts';

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method not allowed' }, 405);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ success: false, error: 'Invalid JSON body' }, 400);
  }

  const sessionId = typeof body.session_id === 'string' ? body.session_id.trim() : '';
  const installationId = typeof body.installation_id === 'string' ? body.installation_id.trim() : '';
  const appVersion = typeof body.app_version === 'string' ? body.app_version.trim().slice(0, 32) : undefined;
  const hasTelegramField = Object.prototype.hasOwnProperty.call(body, 'telegram_chat_id');

  if (!isUuid(sessionId) || !isUuid(installationId)) {
    return jsonResponse({ success: false, code: 'INVALID_PARAMS', error: 'Valid session_id and installation_id are required.' }, 400);
  }

  try {
    const supabase = getServiceClient();

    const { data: sessionRow, error: sessionErr } = await supabase
      .from('sessions')
      .select('id, gym_id, installation_id, is_active, last_app_version')
      .eq('id', sessionId)
      .eq('installation_id', installationId)
      .maybeSingle();

    if (sessionErr) {
      console.error('[license-heartbeat] session lookup error:', sessionErr);
      return jsonResponse({ success: false, error: 'Server error' }, 500);
    }

    if (!sessionRow) {
      return jsonResponse({ success: false, code: 'SESSION_INVALID', error: 'Session not found.' }, 401);
    }

    if (!sessionRow.is_active) {
      return jsonResponse({
        success: false,
        code: 'SESSION_REVOKED',
        error: 'This device session is no longer active.',
      }, 403);
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const sessionUpdate: Record<string, unknown> = { last_heartbeat_at: nowIso };
    if (appVersion !== undefined && appVersion !== '') {
      sessionUpdate.last_app_version = appVersion;
    }

    const { error: updSessionErr } = await supabase
      .from('sessions')
      .update(sessionUpdate)
      .eq('id', sessionRow.id);

    if (updSessionErr) {
      console.error('[license-heartbeat] session update error:', updSessionErr);
    }

    if (hasTelegramField) {
      const rawChat = body.telegram_chat_id;
      const normalizedChat = (typeof rawChat === 'string' && rawChat.trim() !== '') ? rawChat.trim().slice(0, 64) : null;

      const { data: existingGym } = await supabase
        .from('gyms')
        .select('telegram_chat_id, telegram_linked_at')
        .eq('id', sessionRow.gym_id)
        .maybeSingle();

      const prevChat = existingGym?.telegram_chat_id || null;
      if (prevChat !== normalizedChat) {
        const gymUpdate = normalizedChat
          ? { telegram_chat_id: normalizedChat, telegram_linked_at: nowIso }
          : { telegram_chat_id: null, telegram_linked_at: null };

        const { error: updGymErr } = await supabase
          .from('gyms')
          .update(gymUpdate)
          .eq('id', sessionRow.gym_id);

        if (updGymErr) {
          console.error('[license-heartbeat] telegram sync error:', updGymErr);
        }
      }
    }

    const { data: licenseRow, error: licErr } = await supabase
      .from('licenses')
      .select('id, gym_id, plan_type, status, subscription_ends_at, grace_period_days')
      .eq('gym_id', sessionRow.gym_id)
      .maybeSingle();

    if (licErr || !licenseRow) {
      return jsonResponse({ success: false, code: 'LICENSE_NOT_FOUND', error: 'License record not found.' }, 404);
    }

    const effectiveStatus = deriveEffectiveStatus(
      licenseRow.status,
      licenseRow.subscription_ends_at,
      licenseRow.grace_period_days,
      nowMs,
    );

    if (licenseRow.status === 'active' && effectiveStatus === 'expired') {
      await supabase
        .from('licenses')
        .update({ status: 'expired', updated_at: nowIso })
        .eq('id', licenseRow.id);
    }

    const payload = buildLeasePayload({
      gym_id: licenseRow.gym_id,
      session_id: sessionRow.id,
      installation_id: sessionRow.installation_id,
      status: effectiveStatus,
      plan_type: licenseRow.plan_type,
      subscription_ends_at: licenseRow.subscription_ends_at,
      grace_period_days: licenseRow.grace_period_days,
      nowMs,
    });

    const signed = await signLeasePayload(payload);

    let messages: Array<{
      id: string;
      title: string | null;
      body: string;
      audience_role: string;
      is_urgent: boolean;
      created_at: string;
    }> = [];

    try {
      const cutoffIso = new Date(nowMs - 7 * 86_400_000).toISOString();
      const { data: deliveryRows, error: msgErr } = await supabase
        .from('admin_message_deliveries')
        .select('created_at, admin_messages!inner(id, title, body, audience_role, is_urgent, created_at, expires_at)')
        .eq('gym_id', sessionRow.gym_id)
        .gt('admin_messages.expires_at', nowIso)
        .gt('admin_messages.created_at', cutoffIso)
        .order('created_at', { ascending: false })
        .limit(20);

      if (!msgErr && Array.isArray(deliveryRows)) {
        messages = deliveryRows
          .map((row) => {
            const rel = row.admin_messages as unknown;
            const msg = Array.isArray(rel) ? rel[0] : (rel as Record<string, unknown> | null);
            if (!msg || !msg.id) return null;
            return {
              id: String(msg.id),
              title: msg.title ? String(msg.title) : null,
              body: String(msg.body || ''),
              audience_role: String(msg.audience_role || 'owner_only'),
              is_urgent: Boolean(msg.is_urgent),
              created_at: String(msg.created_at || row.created_at),
            };
          })
          .filter((m): m is NonNullable<typeof m> => m !== null)
          .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      }
    } catch (msgErr) {
      console.warn('[license-heartbeat] admin_messages lookup failed:', msgErr);
      messages = [];
    }

    return jsonResponse({
      success: true,
      token: signed.token,
      lease: signed.payload,
      messages,
    }, 200);
  } catch (err) {
    console.error('[license-heartbeat] Unhandled error:', err);
    return jsonResponse({ success: false, error: 'Internal server error' }, 500);
  }
});
