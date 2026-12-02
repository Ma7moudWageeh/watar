import { getServiceClient, jsonResponse, isUuid } from '../_shared/supabase.ts';
import { sendClockStrikeAlert } from '../_shared/telegram.ts';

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
  const strikeCount = Number.isFinite(Number(body.strike_count)) ? Number(body.strike_count) : 1;
  const detectedUtc = typeof body.detected_utc === 'string' ? body.detected_utc.slice(0, 64) : '';
  const maxSeenUtc = typeof body.max_seen_utc === 'string' ? body.max_seen_utc.slice(0, 64) : '';
  const appVersion = typeof body.app_version === 'string' ? body.app_version.slice(0, 32) : '';

  if (!isUuid(sessionId) || !isUuid(installationId)) {
    return jsonResponse({ success: false, code: 'INVALID_PARAMS', error: 'Valid session_id and installation_id are required.' }, 400);
  }

  try {
    const supabase = getServiceClient();

    const { data: sessionRow, error: sessionErr } = await supabase
      .from('sessions')
      .select('id, gym_id, installation_id, gyms(id, name)')
      .eq('id', sessionId)
      .eq('installation_id', installationId)
      .maybeSingle();

    if (sessionErr) {
      console.error('[license-report-strike] lookup error:', sessionErr);
      return jsonResponse({ success: false, error: 'Server error' }, 500);
    }

    if (!sessionRow) {
      return jsonResponse({ success: false, code: 'SESSION_INVALID', error: 'Session not found.' }, 401);
    }

    const gymRelation = sessionRow.gyms as unknown;
    const gymName = Array.isArray(gymRelation)
      ? (gymRelation[0]?.name || 'Unknown Gym')
      : ((gymRelation as { name?: string } | null)?.name || 'Unknown Gym');

    await supabase.from('audit_logs').insert({
      gym_id: sessionRow.gym_id,
      event_type: 'clock_rollback_strike',
      actor: 'desktop_client',
      metadata: {
        session_id: sessionRow.id,
        installation_id: installationId,
        strike_count: strikeCount,
        detected_utc: detectedUtc,
        max_seen_utc: maxSeenUtc,
        app_version: appVersion,
      },
    });

    await sendClockStrikeAlert({
      gymName,
      gymId: sessionRow.gym_id,
      strikeCount,
      detectedUtc,
      maxSeenUtc,
      appVersion,
    });

    return jsonResponse({ success: true }, 200);
  } catch (err) {
    console.error('[license-report-strike] Unhandled error:', err);
    return jsonResponse({ success: false, error: 'Internal server error' }, 500);
  }
});
