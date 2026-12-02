import { getServiceClient, jsonResponse } from '../_shared/supabase.ts';
import { sendExpiryWarningAlert, sendSilentOfflineAlert } from '../_shared/telegram.ts';

const MS_PER_DAY = 86_400_000;

function isAuthorizedCron(req: Request): boolean {
  const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').trim();
  const cronSecret = (Deno.env.get('CRON_SECRET') || '').trim();
  const authHeader = (req.headers.get('authorization') || '').trim();
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const xCron = (req.headers.get('x-cron-secret') || '').trim();

  if (serviceRoleKey && bearerToken === serviceRoleKey) return true;
  if (cronSecret && (xCron === cronSecret || bearerToken === cronSecret)) return true;
  return false;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return jsonResponse({ success: false, error: 'Method not allowed' }, 405);
  }

  if (!isAuthorizedCron(req)) {
    return jsonResponse({ success: false, error: 'Unauthorized' }, 401);
  }

  try {
    const supabase = getServiceClient();
    const nowMs = Date.now();
    const fiveDaysMs = 5 * MS_PER_DAY;
    const tenDaysMs = 10 * MS_PER_DAY;
    const cooldownSinceIso = new Date(nowMs - 23 * 3600 * 1000).toISOString();

    const { data: licenses, error: licErr } = await supabase
      .from('licenses')
      .select('id, gym_id, status, subscription_ends_at, grace_period_days, gyms(id, name)')
      .eq('status', 'active');

    if (licErr) {
      throw new Error(licErr.message);
    }

    const { data: activeSessions, error: sessErr } = await supabase
      .from('sessions')
      .select('id, gym_id, device_label, last_heartbeat_at')
      .eq('is_active', true);

    if (sessErr) {
      throw new Error(sessErr.message);
    }

    const { data: recentAlerts } = await supabase
      .from('audit_logs')
      .select('gym_id, event_type')
      .in('event_type', ['daily_expiry_alert', 'daily_offline_alert'])
      .gte('created_at', cooldownSinceIso);

    const alertedRecently = new Set<string>(
      (recentAlerts || []).map((r) => `${r.event_type}:${r.gym_id}`),
    );

    const sessionByGym = new Map<string, { device_label: string; last_heartbeat_at: string }>();
    for (const s of activeSessions || []) {
      sessionByGym.set(s.gym_id, {
        device_label: s.device_label,
        last_heartbeat_at: s.last_heartbeat_at,
      });
    }

    let expiryAlertsSent = 0;
    let offlineAlertsSent = 0;

    for (const lic of licenses || []) {
      const gymRel = lic.gyms as unknown;
      const gymName = Array.isArray(gymRel)
        ? (gymRel[0]?.name || 'Unknown Gym')
        : ((gymRel as { name?: string } | null)?.name || 'Unknown Gym');

      const endsMs = Date.parse(lic.subscription_ends_at);
      const graceMs = Math.max(0, Number(lic.grace_period_days) || 0) * MS_PER_DAY;

      // 1. 5-day expiry reminder (includes active window within 5d and grace period)
      if (Number.isFinite(endsMs) && endsMs - nowMs <= fiveDaysMs && nowMs <= endsMs + graceMs) {
        if (!alertedRecently.has(`daily_expiry_alert:${lic.gym_id}`)) {
          const daysRemaining = Math.max(0, Math.ceil((endsMs - nowMs) / MS_PER_DAY));
          const inGrace = nowMs > endsMs;
          await sendExpiryWarningAlert({
            gymName,
            gymId: lic.gym_id,
            endsAt: lic.subscription_ends_at,
            daysRemaining,
            inGrace,
          });
          await supabase.from('audit_logs').insert({
            gym_id: lic.gym_id,
            event_type: 'daily_expiry_alert',
            actor: 'daily_cron',
            metadata: { days_remaining: daysRemaining, in_grace: inGrace, subscription_ends_at: lic.subscription_ends_at },
          });
          expiryAlertsSent++;
        }
      }

      // 2. 10-day silent offline check for active licenses
      const sess = sessionByGym.get(lic.gym_id);
      if (sess?.last_heartbeat_at) {
        const hbMs = Date.parse(sess.last_heartbeat_at);
        if (Number.isFinite(hbMs) && nowMs - hbMs >= tenDaysMs) {
          if (!alertedRecently.has(`daily_offline_alert:${lic.gym_id}`)) {
            const daysSilent = Math.floor((nowMs - hbMs) / MS_PER_DAY);
            await sendSilentOfflineAlert({
              gymName,
              gymId: lic.gym_id,
              lastHeartbeatAt: sess.last_heartbeat_at,
              daysSilent,
              deviceLabel: sess.device_label,
            });
            await supabase.from('audit_logs').insert({
              gym_id: lic.gym_id,
              event_type: 'daily_offline_alert',
              actor: 'daily_cron',
              metadata: { days_silent: daysSilent, last_heartbeat_at: sess.last_heartbeat_at },
            });
            offlineAlertsSent++;
          }
        }
      }
    }

    return jsonResponse({
      success: true,
      expiry_alerts_sent: expiryAlertsSent,
      offline_alerts_sent: offlineAlertsSent,
    }, 200);
  } catch (err) {
    console.error('[license-daily-alerts] Error:', err);
    return jsonResponse({
      success: false,
      error: err instanceof Error ? err.message : 'Internal server error',
    }, 500);
  }
});
