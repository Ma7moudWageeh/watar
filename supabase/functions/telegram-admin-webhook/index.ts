import { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { getServiceClient, jsonResponse } from '../_shared/supabase.ts';
import {
  escapeHtml,
  getAdminBotConfig,
  sendAdminMessage,
  editAdminMessage,
  answerCallbackQuery,
} from '../_shared/telegram.ts';
import {
  GymOverview,
  fmtDate,
  mainMenuKeyboard,
  mainMenuText,
  formatStatsText,
  formatGymCard,
} from './formatters.ts';
import {
  getBotState,
  setBotState,
  clearBotState,
  startNewGymWizard,
  startBroadcastWizard,
  completeNewGymPlan,
  handleBroadcastFilterSelect,
  executeBroadcastConfirm,
  handleActiveFlowText,
} from './flows.ts';

async function searchGyms(
  supabase: SupabaseClient,
  query: string,
  limit = 8,
  offset = 0,
): Promise<{ total_count: number; items: GymOverview[] }> {
  const { data, error } = await supabase.rpc('admin_search_gyms', {
    p_query: query,
    p_limit: limit,
    p_offset: offset,
  });
  if (error || !data) {
    throw new Error(error?.message || 'Search failed');
  }
  return {
    total_count: Number(data.total_count ?? 0),
    items: (data.items || []) as GymOverview[],
  };
}

async function resolveSingleGym(supabase: SupabaseClient, query: string): Promise<GymOverview | null> {
  const clean = query.trim();
  if (!clean) {
    await sendAdminMessage('Please provide a gym name, email, phone, or ID.');
    return null;
  }
  const { items } = await searchGyms(supabase, clean, 8, 0);
  if (items.length === 0) {
    await sendAdminMessage(`No gym found matching <code>${escapeHtml(clean)}</code>.`);
    return null;
  }
  if (items.length === 1) {
    return items[0];
  }
  const buttons = items.map((g) => [{
    text: `${g.name} (${g.email || g.license?.effective_status || 'gym'})`.slice(0, 60),
    callback_data: `g:open:${g.gym_id}`,
  }]);
  await sendAdminMessage(
    `Multiple gyms matched <code>${escapeHtml(clean)}</code>. Select one:`,
    { replyMarkup: { inline_keyboard: buttons } },
  );
  return null;
}

async function fetchAuditLogsText(supabase: SupabaseClient, gymId?: string | null): Promise<string> {
  let query = supabase
    .from('audit_logs')
    .select('id, gym_id, event_type, actor, metadata, created_at, gyms(name)')
    .order('created_at', { ascending: false })
    .limit(10);

  if (gymId) {
    query = query.eq('gym_id', gymId);
  }

  const { data, error } = await query;
  if (error) {
    return `<b>Failed to load logs:</b> ${escapeHtml(error.message)}`;
  }
  if (!data || data.length === 0) {
    return '<b>Audit Logs:</b> No events recorded yet.';
  }

  const lines = data.map((row) => {
    const rel = row.gyms as unknown;
    const gymName = Array.isArray(rel)
      ? rel[0]?.name
      : (rel as { name?: string } | null)?.name;
    const label = gymName ? `<b>${escapeHtml(gymName)}</b>` : '<i>System</i>';
    return `- <code>${escapeHtml(fmtDate(row.created_at))}</code> | <b>${escapeHtml(row.event_type)}</b> (${label}, by ${escapeHtml(row.actor)})`;
  });

  return ['<b>Recent Audit Logs (latest 10)</b>', '', ...lines].join('\n');
}

async function showGymsPage(
  supabase: SupabaseClient,
  offset: number,
  editTarget?: { chatId: string; messageId: number },
): Promise<void> {
  const limit = 8;
  const { total_count, items } = await searchGyms(supabase, '', limit, offset);
  if (items.length === 0) {
    const emptyText = '<b>Registered Gyms (0)</b>\nUse /new_gym to onboard your first gym.';
    if (editTarget) {
      await editAdminMessage(editTarget.chatId, editTarget.messageId, emptyText, { replyMarkup: mainMenuKeyboard() });
    } else {
      await sendAdminMessage(emptyText, { replyMarkup: mainMenuKeyboard() });
    }
    return;
  }

  const rows: Array<Array<{ text: string; callback_data: string }>> = items.map((g) => {
    const st = g.license?.effective_status?.toUpperCase() || 'NONE';
    return [{
      text: `${g.name} [${st}]`.slice(0, 60),
      callback_data: `g:open:${g.gym_id}`,
    }];
  });

  const navRow: Array<{ text: string; callback_data: string }> = [];
  if (offset > 0) {
    navRow.push({ text: '< Prev', callback_data: `m:gyms:${Math.max(0, offset - limit)}` });
  }
  if (offset + limit < total_count) {
    navRow.push({ text: 'Next >', callback_data: `m:gyms:${offset + limit}` });
  }
  if (navRow.length > 0) rows.push(navRow);
  rows.push([{ text: 'Main Menu', callback_data: 'm:menu' }]);

  const text = `<b>Registered Gyms (${total_count})</b>\nShowing ${offset + 1}-${offset + items.length}:`;
  const markup = { inline_keyboard: rows };

  if (editTarget) {
    await editAdminMessage(editTarget.chatId, editTarget.messageId, text, { replyMarkup: markup });
  } else {
    await sendAdminMessage(text, { replyMarkup: markup });
  }
}

async function handleCommand(
  supabase: SupabaseClient,
  chatId: string,
  rawText: string,
): Promise<void> {
  const parts = rawText.trim().split(/\s+/);
  const cmd = parts[0].split('@')[0].toLowerCase();
  const rest = rawText.trim().slice(parts[0].length).trim();

  if (cmd === '/cancel') {
    await clearBotState(supabase, chatId);
    await sendAdminMessage('Active action cancelled.', { replyMarkup: mainMenuKeyboard() });
    return;
  }

  // Clear stale wizard states whenever an explicit slash command is run
  await clearBotState(supabase, chatId);

  if (cmd === '/start' || cmd === '/menu' || cmd === '/help') {
    await sendAdminMessage(mainMenuText(), { replyMarkup: mainMenuKeyboard() });
    return;
  }

  if (cmd === '/stats') {
    const { data, error } = await supabase.rpc('admin_get_stats');
    if (error || !data) {
      await sendAdminMessage(`<b>Failed to load stats:</b> ${escapeHtml(error?.message || 'Error')}`);
      return;
    }
    await sendAdminMessage(formatStatsText(data as Record<string, unknown>), { replyMarkup: mainMenuKeyboard() });
    return;
  }

  if (cmd === '/gyms') {
    const page = Math.max(0, (parseInt(parts[1] || '1', 10) || 1) - 1);
    await showGymsPage(supabase, page * 8);
    return;
  }

  if (cmd === '/gym') {
    const gym = await resolveSingleGym(supabase, rest);
    if (!gym) return;
    const card = formatGymCard(gym);
    await sendAdminMessage(card.text, { replyMarkup: card.reply_markup });
    return;
  }

  if (cmd === '/new_gym') {
    await startNewGymWizard(supabase, chatId);
    return;
  }

  if (cmd === '/broadcast') {
    await startBroadcastWizard(supabase, chatId);
    return;
  }

  if (cmd === '/extend') {
    const match = rest.match(/^(.*\S)\s+(\d+)$/);
    if (!match) {
      await sendAdminMessage('Usage: <code>/extend &lt;gym query&gt; &lt;days&gt;</code>\nExample: <code>/extend Alpha Gym 30</code>');
      return;
    }
    const query = match[1].trim();
    const days = parseInt(match[2], 10);
    const gym = await resolveSingleGym(supabase, query);
    if (!gym) return;
    const { data, error } = await supabase.rpc('admin_extend_license', {
      p_gym_id: gym.gym_id,
      p_days: days,
      p_plan_type: null,
      p_actor: 'telegram_admin',
    });
    if (error || !data) {
      await sendAdminMessage(`<b>Failed to extend:</b> ${escapeHtml(error?.message || 'Error')}`);
      return;
    }
    const card = formatGymCard(data as GymOverview);
    await sendAdminMessage(`<b>Extended by +${days} days</b>\n\n${card.text}`, { replyMarkup: card.reply_markup });
    return;
  }

  if (cmd === '/grace') {
    const match = rest.match(/^(.*\S)\s+(\d+)$/);
    if (!match) {
      await sendAdminMessage('Usage: <code>/grace &lt;gym query&gt; &lt;days&gt;</code>\nExample: <code>/grace Alpha Gym 7</code>');
      return;
    }
    const query = match[1].trim();
    const days = parseInt(match[2], 10);
    const gym = await resolveSingleGym(supabase, query);
    if (!gym) return;
    const { data, error } = await supabase.rpc('admin_set_grace_period', {
      p_gym_id: gym.gym_id,
      p_grace_days: days,
      p_actor: 'telegram_admin',
    });
    if (error || !data) {
      await sendAdminMessage(`<b>Failed to update grace period:</b> ${escapeHtml(error?.message || 'Error')}`);
      return;
    }
    const card = formatGymCard(data as GymOverview);
    await sendAdminMessage(`<b>Grace period updated to ${days} days</b>\n\n${card.text}`, { replyMarkup: card.reply_markup });
    return;
  }

  if (cmd === '/freeze' || cmd === '/unfreeze' || cmd === '/suspend' || cmd === '/activate') {
    const gym = await resolveSingleGym(supabase, rest);
    if (!gym) return;

    let rpcName = 'admin_freeze_license';
    let rpcArgs: Record<string, unknown> = { p_gym_id: gym.gym_id, p_actor: 'telegram_admin' };
    let headline = 'License Frozen';

    if (cmd === '/unfreeze') {
      rpcName = 'admin_unfreeze_license';
      headline = 'License Unfrozen (Expiry shifted forward)';
    } else if (cmd === '/suspend') {
      rpcName = 'admin_set_status';
      rpcArgs = { p_gym_id: gym.gym_id, p_status: 'suspended', p_actor: 'telegram_admin' };
      headline = 'License Suspended';
    } else if (cmd === '/activate') {
      rpcName = 'admin_set_status';
      rpcArgs = { p_gym_id: gym.gym_id, p_status: 'active', p_actor: 'telegram_admin' };
      headline = 'License Activated';
    }

    const { data, error } = await supabase.rpc(rpcName, rpcArgs);
    if (error || !data) {
      await sendAdminMessage(`<b>Operation failed:</b> ${escapeHtml(error?.message || 'Error')}`);
      return;
    }
    const card = formatGymCard(data as GymOverview);
    await sendAdminMessage(`<b>${headline}</b>\n\n${card.text}`, { replyMarkup: card.reply_markup });
    return;
  }

  if (cmd === '/unlink') {
    const gym = await resolveSingleGym(supabase, rest);
    if (!gym) return;
    const { data, error } = await supabase.rpc('admin_unlink_session', {
      p_gym_id: gym.gym_id,
      p_actor: 'telegram_admin',
    });
    if (error || !data) {
      await sendAdminMessage(`<b>Failed to unlink session:</b> ${escapeHtml(error?.message || 'Error')}`);
      return;
    }
    const overview = data.overview as GymOverview;
    const card = formatGymCard(overview);
    await sendAdminMessage(
      `<b>PC Session Unlinked (${data.deactivated_sessions ?? 0} deactivated)</b>\n\n${card.text}`,
      { replyMarkup: card.reply_markup },
    );
    return;
  }

  if (cmd === '/reset_transfers') {
    const gym = await resolveSingleGym(supabase, rest);
    if (!gym) return;
    const { data, error } = await supabase.rpc('admin_reset_transfers', {
      p_gym_id: gym.gym_id,
      p_actor: 'telegram_admin',
    });
    if (error || !data) {
      await sendAdminMessage(`<b>Failed to reset transfers:</b> ${escapeHtml(error?.message || 'Error')}`);
      return;
    }
    const card = formatGymCard(data as GymOverview);
    await sendAdminMessage(`<b>Monthly Transfers Reset (0/2 used)</b>\n\n${card.text}`, { replyMarkup: card.reply_markup });
    return;
  }

  if (cmd === '/reset_pass') {
    const gym = await resolveSingleGym(supabase, rest);
    if (!gym) return;
    if (!gym.auth_user_id) {
      await sendAdminMessage('This gym has no linked Auth user.');
      return;
    }
    await setBotState(supabase, chatId, 'reset_pass', 'await_password', {
      gym_id: gym.gym_id,
      auth_user_id: gym.auth_user_id,
      gym_name: gym.name,
    });
    await sendAdminMessage(
      `Enter the <b>new password</b> (min 8 chars) for <b>${escapeHtml(gym.name)}</b> (or /cancel):`,
    );
    return;
  }

  if (cmd === '/logs') {
    if (!rest) {
      await sendAdminMessage(await fetchAuditLogsText(supabase, null), { replyMarkup: mainMenuKeyboard() });
      return;
    }
    const gym = await resolveSingleGym(supabase, rest);
    if (!gym) return;
    await sendAdminMessage(await fetchAuditLogsText(supabase, gym.gym_id), { replyMarkup: mainMenuKeyboard() });
    return;
  }

  await sendAdminMessage('Unknown command. Send /menu to see all available controls.');
}

async function handleCallback(
  supabase: SupabaseClient,
  chatId: string,
  callbackId: string,
  messageId: number,
  dataStr: string,
): Promise<void> {
  await answerCallbackQuery(callbackId);

  if (dataStr === 'm:menu') {
    await clearBotState(supabase, chatId);
    await editAdminMessage(chatId, messageId, mainMenuText(), { replyMarkup: mainMenuKeyboard() });
    return;
  }

  if (dataStr === 'm:stats') {
    const { data } = await supabase.rpc('admin_get_stats');
    await editAdminMessage(chatId, messageId, formatStatsText((data || {}) as Record<string, unknown>), {
      replyMarkup: mainMenuKeyboard(),
    });
    return;
  }

  if (dataStr.startsWith('m:gyms:')) {
    const offset = parseInt(dataStr.slice('m:gyms:'.length), 10) || 0;
    await showGymsPage(supabase, offset, { chatId, messageId });
    return;
  }

  if (dataStr === 'm:new') {
    await startNewGymWizard(supabase, chatId);
    return;
  }

  if (dataStr === 'm:bc') {
    await startBroadcastWizard(supabase, chatId);
    return;
  }

  if (dataStr === 'm:logs') {
    await sendAdminMessage(await fetchAuditLogsText(supabase, null), { replyMarkup: mainMenuKeyboard() });
    return;
  }

  if (dataStr === 'ng:cancel') {
    await clearBotState(supabase, chatId);
    await editAdminMessage(chatId, messageId, 'Gym onboarding cancelled.', { replyMarkup: mainMenuKeyboard() });
    return;
  }

  if (dataStr.startsWith('ng:plan:')) {
    const planType = dataStr.slice('ng:plan:'.length) as 'monthly' | 'quarterly' | 'yearly';
    const state = await getBotState(supabase, chatId);
    if (!state || state.flow !== 'new_gym') {
      await sendAdminMessage('No active onboarding session. Run /new_gym to start.');
      return;
    }
    await completeNewGymPlan(supabase, chatId, messageId, planType, state);
    return;
  }

  if (dataStr === 'bc:cancel') {
    await clearBotState(supabase, chatId);
    await editAdminMessage(chatId, messageId, 'Broadcast cancelled.', { replyMarkup: mainMenuKeyboard() });
    return;
  }

  if (dataStr.startsWith('bc:f:')) {
    const filter = dataStr.slice('bc:f:'.length);
    await handleBroadcastFilterSelect(supabase, chatId, messageId, filter);
    return;
  }

  if (dataStr === 'bc:confirm') {
    const state = await getBotState(supabase, chatId);
    if (!state || state.flow !== 'broadcast' || state.step !== 'confirm') {
      await sendAdminMessage('No pending broadcast to confirm. Run /broadcast to start.');
      return;
    }
    await executeBroadcastConfirm(supabase, chatId, messageId, state);
    return;
  }

  if (dataStr.startsWith('g:')) {
    const segs = dataStr.split(':');
    const action = segs[1];
    const gymId = segs[2];
    if (!gymId) return;

    if (action === 'open') {
      const { data } = await supabase.rpc('get_gym_overview', { p_gym_id: gymId });
      if (!data) {
        await sendAdminMessage('Gym not found.');
        return;
      }
      const card = formatGymCard(data as GymOverview);
      await editAdminMessage(chatId, messageId, card.text, { replyMarkup: card.reply_markup });
      return;
    }

    if (action === 'ext30' || action === 'ext90') {
      const days = action === 'ext30' ? 30 : 90;
      const { data, error } = await supabase.rpc('admin_extend_license', {
        p_gym_id: gymId,
        p_days: days,
        p_plan_type: null,
        p_actor: 'telegram_admin',
      });
      if (error || !data) {
        await sendAdminMessage(`<b>Failed:</b> ${escapeHtml(error?.message || 'Error')}`);
        return;
      }
      const card = formatGymCard(data as GymOverview);
      await editAdminMessage(chatId, messageId, `<b>Extended +${days}d</b>\n\n${card.text}`, { replyMarkup: card.reply_markup });
      return;
    }

    if (action === 'extc') {
      await setBotState(supabase, chatId, 'extend_custom', 'await_days', { gym_id: gymId });
      await sendAdminMessage('Enter number of days to add (e.g. <code>45</code>), or /cancel:');
      return;
    }

    if (action === 'grace') {
      await setBotState(supabase, chatId, 'grace_custom', 'await_days', { gym_id: gymId });
      await sendAdminMessage('Enter new grace period in days (e.g. <code>7</code> or <code>0</code>), or /cancel:');
      return;
    }

    if (action === 'frz' || action === 'unfrz' || action === 'susp' || action === 'act') {
      const rpcName = action === 'frz'
        ? 'admin_freeze_license'
        : action === 'unfrz'
          ? 'admin_unfreeze_license'
          : 'admin_set_status';
      const rpcArgs = (action === 'susp' || action === 'act')
        ? { p_gym_id: gymId, p_status: action === 'susp' ? 'suspended' : 'active', p_actor: 'telegram_admin' }
        : { p_gym_id: gymId, p_actor: 'telegram_admin' };
      const { data, error } = await supabase.rpc(rpcName, rpcArgs);
      if (error || !data) {
        await sendAdminMessage(`<b>Operation failed:</b> ${escapeHtml(error?.message || 'Error')}`);
        return;
      }
      const card = formatGymCard(data as GymOverview);
      await editAdminMessage(chatId, messageId, card.text, { replyMarkup: card.reply_markup });
      return;
    }

    if (action === 'unlnk') {
      const { data, error } = await supabase.rpc('admin_unlink_session', {
        p_gym_id: gymId,
        p_actor: 'telegram_admin',
      });
      if (error || !data) {
        await sendAdminMessage(`<b>Failed:</b> ${escapeHtml(error?.message || 'Error')}`);
        return;
      }
      const card = formatGymCard(data.overview as GymOverview);
      await editAdminMessage(chatId, messageId, `<b>PC Session Unlinked</b>\n\n${card.text}`, { replyMarkup: card.reply_markup });
      return;
    }

    if (action === 'rsttr') {
      const { data, error } = await supabase.rpc('admin_reset_transfers', {
        p_gym_id: gymId,
        p_actor: 'telegram_admin',
      });
      if (error || !data) {
        await sendAdminMessage(`<b>Failed:</b> ${escapeHtml(error?.message || 'Error')}`);
        return;
      }
      const card = formatGymCard(data as GymOverview);
      await editAdminMessage(chatId, messageId, `<b>Transfers Reset (0/2)</b>\n\n${card.text}`, { replyMarkup: card.reply_markup });
      return;
    }

    if (action === 'pass') {
      const { data } = await supabase.rpc('get_gym_overview', { p_gym_id: gymId });
      const gym = data as GymOverview | null;
      if (!gym?.auth_user_id) {
        await sendAdminMessage('Gym account has no auth_user_id.');
        return;
      }
      await setBotState(supabase, chatId, 'reset_pass', 'await_password', {
        gym_id: gym.gym_id,
        auth_user_id: gym.auth_user_id,
        gym_name: gym.name,
      });
      await sendAdminMessage(`Enter the <b>new password</b> (min 8 chars) for <b>${escapeHtml(gym.name)}</b>, or /cancel:`);
      return;
    }

    if (action === 'logs') {
      await sendAdminMessage(await fetchAuditLogsText(supabase, gymId));
      return;
    }
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return jsonResponse({ ok: true }, 200);
  }

  let adminChatId: string;
  try {
    adminChatId = getAdminBotConfig().adminChatId;
  } catch (err) {
    console.error('[telegram-admin-webhook] Bot env missing:', err);
    return jsonResponse({ ok: true }, 200);
  }

  const webhookSecret = (Deno.env.get('TELEGRAM_WEBHOOK_SECRET') || '').trim();
  if (webhookSecret) {
    const headerSecret = req.headers.get('x-telegram-bot-api-secret-token') || '';
    if (headerSecret !== webhookSecret) {
      return jsonResponse({ ok: true }, 200);
    }
  }

  let update: Record<string, unknown>;
  try {
    update = await req.json();
  } catch {
    return jsonResponse({ ok: true }, 200);
  }

  const msg = update.message as { chat?: { id?: number | string }; text?: string } | undefined;
  const cb = update.callback_query as {
    id?: string;
    data?: string;
    from?: { id?: number | string };
    message?: { chat?: { id?: number | string }; message_id?: number };
  } | undefined;

  const incomingChatId = msg?.chat?.id ?? cb?.message?.chat?.id ?? cb?.from?.id;
  // Silently ignore updates from any non-admin chat without executing or leaking info
  if (incomingChatId === undefined || String(incomingChatId) !== String(adminChatId)) {
    return jsonResponse({ ok: true }, 200);
  }

  const chatId = String(incomingChatId);

  try {
    const supabase = getServiceClient();

    if (cb?.id && cb.data && cb.message?.message_id) {
      await handleCallback(supabase, chatId, cb.id, cb.message.message_id, cb.data);
      return jsonResponse({ ok: true }, 200);
    }

    if (msg?.text) {
      const text = msg.text;
      if (text.trim().startsWith('/')) {
        await handleCommand(supabase, chatId, text);
      } else {
        const state = await getBotState(supabase, chatId);
        if (state && state.flow) {
          await handleActiveFlowText(supabase, chatId, text, state);
        } else {
          await sendAdminMessage('Send /menu to open the Gym Pro Control Center.');
        }
      }
    }
  } catch (err) {
    console.error('[telegram-admin-webhook] Error processing update:', err);
    try {
      await sendAdminMessage(`<b>Admin Bot Error:</b> ${escapeHtml(err instanceof Error ? err.message : String(err))}`);
    } catch {
      // Ignore secondary failure
    }
  }

  return jsonResponse({ ok: true }, 200);
});
