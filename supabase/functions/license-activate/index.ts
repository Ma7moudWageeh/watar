import { getAnonClient, getServiceClient, jsonResponse, isUuid } from '../_shared/supabase.ts';
import { buildLeasePayload, signLeasePayload } from '../_shared/signing.ts';
import { sendTransferAlert } from '../_shared/telegram.ts';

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

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const installationId = typeof body.installation_id === 'string' ? body.installation_id.trim() : '';
  const deviceLabel = typeof body.device_label === 'string' ? body.device_label.trim().slice(0, 120) : '';
  const appVersion = typeof body.app_version === 'string' ? body.app_version.trim().slice(0, 32) : '';
  const confirmTransfer = body.confirm_transfer === true;
  const telegramChatId = typeof body.telegram_chat_id === 'string' && body.telegram_chat_id.trim() !== ''
    ? body.telegram_chat_id.trim().slice(0, 64)
    : null;

  if (!email || !password) {
    return jsonResponse({ success: false, code: 'MISSING_CREDENTIALS', error: 'Email and password are required.' }, 400);
  }
  if (!isUuid(installationId)) {
    return jsonResponse({ success: false, code: 'INVALID_INSTALLATION_ID', error: 'Valid installation_id UUID is required.' }, 400);
  }

  try {
    const anonClient = getAnonClient();
    const { data: authData, error: authError } = await anonClient.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !authData?.user?.id) {
      return jsonResponse({
        success: false,
        code: 'INVALID_CREDENTIALS',
        error: 'Invalid email or password.',
      }, 401);
    }

    const serviceClient = getServiceClient();
    const { data: rpcData, error: rpcError } = await serviceClient.rpc('client_activate_session', {
      p_auth_user_id: authData.user.id,
      p_installation_id: installationId,
      p_device_label: deviceLabel,
      p_app_version: appVersion,
      p_confirm_transfer: confirmTransfer,
      p_telegram_chat_id: telegramChatId,
    });

    if (rpcError || !rpcData) {
      console.error('[license-activate] RPC error:', rpcError);
      return jsonResponse({ success: false, error: 'Activation failed due to server error.' }, 500);
    }

    if (!rpcData.ok) {
      if (rpcData.code === 'TRANSFER_REQUIRED') {
        return jsonResponse({
          success: false,
          code: 'TRANSFER_REQUIRED',
          gym_id: rpcData.gym_id,
          gym_name: rpcData.gym_name,
          active_device_label: rpcData.active_device_label,
          last_heartbeat_at: rpcData.last_heartbeat_at,
          transfers_used: rpcData.transfers_used,
          max_transfers: rpcData.max_transfers,
          remaining_transfers: rpcData.remaining_transfers,
          error: 'This license is currently active on another PC.',
        }, 409);
      }

      if (rpcData.code === 'TRANSFER_LIMIT_REACHED') {
        return jsonResponse({
          success: false,
          code: 'TRANSFER_LIMIT_REACHED',
          gym_id: rpcData.gym_id,
          gym_name: rpcData.gym_name,
          transfers_used: rpcData.transfers_used,
          max_transfers: rpcData.max_transfers,
          remaining_transfers: 0,
          error: 'Monthly device transfer limit reached. Contact support.',
        }, 403);
      }

      return jsonResponse({
        success: false,
        code: rpcData.code || 'LICENSE_NOT_FOUND',
        error: 'No gym license found for this account.',
      }, 404);
    }

    if (rpcData.transferred) {
      await sendTransferAlert({
        gymName: rpcData.gym?.name || 'Unknown Gym',
        gymId: rpcData.gym?.id || '',
        previousDevice: rpcData.previous_device_label || 'Previous PC',
        newDevice: deviceLabel || 'New PC',
        remainingTransfers: Number(rpcData.remaining_transfers ?? 0),
        maxTransfers: Number(rpcData.max_transfers ?? 2),
      });
    }

    const nowMs = rpcData.server_utc ? Date.parse(rpcData.server_utc) : Date.now();
    const payload = buildLeasePayload({
      gym_id: rpcData.gym.id,
      session_id: rpcData.session.id,
      installation_id: rpcData.session.installation_id,
      status: rpcData.license.status,
      plan_type: rpcData.license.plan_type,
      subscription_ends_at: rpcData.license.subscription_ends_at,
      grace_period_days: rpcData.license.grace_period_days,
      nowMs: Number.isFinite(nowMs) ? nowMs : Date.now(),
    });

    const signed = await signLeasePayload(payload);

    return jsonResponse({
      success: true,
      token: signed.token,
      lease: signed.payload,
      session_id: rpcData.session.id,
      gym: {
        id: rpcData.gym.id,
        name: rpcData.gym.name,
        owner_name: rpcData.gym.owner_name,
        telegram_chat_id: rpcData.gym.telegram_chat_id,
      },
      transferred: Boolean(rpcData.transferred),
      remaining_transfers: rpcData.remaining_transfers,
      max_transfers: rpcData.max_transfers,
    }, 200);
  } catch (err) {
    console.error('[license-activate] Unhandled error:', err);
    return jsonResponse({ success: false, error: 'Internal server error' }, 500);
  }
});
