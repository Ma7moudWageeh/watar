import { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import {
  escapeHtml,
  sendAdminMessage,
  editAdminMessage,
  sendBroadcastBatch,
  BroadcastTarget,
} from '../_shared/telegram.ts';
import {
  GymOverview,
  formatGymCard,
  broadcastAudienceLabel,
  broadcastFilterKeyboard,
  mainMenuKeyboard,
} from './formatters.ts';

export interface BotStateRow {
  chat_id: string;
  flow: string;
  step: string;
  payload: Record<string, unknown>;
}

export async function getBotState(supabase: SupabaseClient, chatId: string): Promise<BotStateRow | null> {
  const { data } = await supabase
    .from('admin_bot_state')
    .select('chat_id, flow, step, payload')
    .eq('chat_id', chatId)
    .maybeSingle();
  return data || null;
}

export async function setBotState(
  supabase: SupabaseClient,
  chatId: string,
  flow: string,
  step: string,
  payload: Record<string, unknown> = {},
): Promise<void> {
  await supabase.from('admin_bot_state').upsert({
    chat_id: chatId,
    flow,
    step,
    payload,
    updated_at: new Date().toISOString(),
  });
}

export async function clearBotState(supabase: SupabaseClient, chatId: string): Promise<void> {
  await supabase.from('admin_bot_state').delete().eq('chat_id', chatId);
}

export async function startNewGymWizard(supabase: SupabaseClient, chatId: string): Promise<void> {
  await setBotState(supabase, chatId, 'new_gym', 'gym_name', {});
  await sendAdminMessage(
    [
      '<b>New Gym Onboarding (Step 1/6)</b>',
      'Enter the <b>Gym Name</b> (send /cancel to abort):',
    ].join('\n'),
  );
}

export async function startBroadcastWizard(supabase: SupabaseClient, chatId: string): Promise<void> {
  await setBotState(supabase, chatId, 'broadcast', 'select_audience', {});
  await sendAdminMessage(
    [
      '<b>Client Broadcast Wizard</b>',
      'Select target gym audience (sent strictly via the Backup Bot to synced gyms):',
    ].join('\n'),
    { replyMarkup: broadcastFilterKeyboard() },
  );
}

export async function completeNewGymPlan(
  supabase: SupabaseClient,
  chatId: string,
  messageId: number,
  planType: 'monthly' | 'quarterly' | 'yearly',
  state: BotStateRow,
): Promise<void> {
  const name = String(state.payload.name || '').trim();
  const ownerName = String(state.payload.owner_name || '').trim();
  const phone = String(state.payload.phone || '').trim();
  const email = String(state.payload.email || '').trim().toLowerCase();
  const password = String(state.payload.password || '');

  if (!name || !email || !password) {
    await clearBotState(supabase, chatId);
    await sendAdminMessage('Wizard state expired or incomplete. Please start again with /new_gym.');
    return;
  }

  const { data: userData, error: createUserErr } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { gym_name: name, owner_name: ownerName },
  });

  if (createUserErr || !userData?.user?.id) {
    await clearBotState(supabase, chatId);
    await sendAdminMessage(`<b>Failed to create auth account:</b> ${escapeHtml(createUserErr?.message || 'Unknown error')}`);
    return;
  }

  const { data: createdOverview, error: rpcErr } = await supabase.rpc('admin_create_gym_license', {
    p_auth_user_id: userData.user.id,
    p_name: name,
    p_owner_name: ownerName,
    p_phone: phone,
    p_plan_type: planType,
    p_duration_days: null,
    p_grace_period_days: null,
    p_notes: '',
    p_actor: 'telegram_admin',
  });

  if (rpcErr || !createdOverview) {
    // Roll back orphan auth user on DB creation failure
    await supabase.auth.admin.deleteUser(userData.user.id);
    await clearBotState(supabase, chatId);
    await sendAdminMessage(`<b>Failed to create gym license record:</b> ${escapeHtml(rpcErr?.message || 'Unknown error')}`);
    return;
  }

  await clearBotState(supabase, chatId);
  await editAdminMessage(
    chatId,
    messageId,
    `<b>Gym Onboarding Complete</b>\nPlan: <b>${escapeHtml(planType.toUpperCase())}</b>\nEmail: <code>${escapeHtml(email)}</code>`,
  );

  const card = formatGymCard(createdOverview as GymOverview);
  await sendAdminMessage(card.text, { replyMarkup: card.reply_markup });
}

export async function handleBroadcastFilterSelect(
  supabase: SupabaseClient,
  chatId: string,
  messageId: number,
  filter: string,
): Promise<void> {
  const { data, error } = await supabase.rpc('admin_get_broadcast_targets', { p_filter: filter });
  if (error || !data) {
    await clearBotState(supabase, chatId);
    await sendAdminMessage(`<b>Failed to query targets:</b> ${escapeHtml(error?.message || 'Unknown error')}`);
    return;
  }

  const linked = Number(data.linked_count ?? 0);
  const unlinked = Number(data.unlinked_count ?? 0);
  const total = Number(data.total_matching ?? 0);
  const label = broadcastAudienceLabel(filter);

  if (linked === 0) {
    await clearBotState(supabase, chatId);
    await editAdminMessage(
      chatId,
      messageId,
      [
        `<b>Broadcast Cancelled -- No Reachable Targets</b>`,
        `<b>Audience:</b> ${escapeHtml(label)}`,
        `<b>Matching Gyms:</b> ${total} (${unlinked} unlinked from Telegram)`,
      ].join('\n'),
      { replyMarkup: mainMenuKeyboard() },
    );
    return;
  }

  await setBotState(supabase, chatId, 'broadcast', 'await_message', {
    filter,
    total_matching: total,
    linked_count: linked,
    unlinked_count: unlinked,
  });

  await editAdminMessage(
    chatId,
    messageId,
    [
      `<b>Broadcast Audience Selected:</b> ${escapeHtml(label)}`,
      `<b>Reachable Synced Gyms:</b> ${linked}`,
      `<b>Unlinked Gyms (skipped):</b> ${unlinked}`,
      '',
      'Send the <b>broadcast message text</b> now (supports standard Telegram Markdown formatting, or /cancel to abort):',
    ].join('\n'),
  );
}

export async function executeBroadcastConfirm(
  supabase: SupabaseClient,
  chatId: string,
  messageId: number,
  state: BotStateRow,
): Promise<void> {
  const filter = String(state.payload.filter || 'all');
  const text = String(state.payload.message_text || '');

  await clearBotState(supabase, chatId);

  if (!text) {
    await editAdminMessage(chatId, messageId, 'Broadcast aborted: empty message text.');
    return;
  }

  await editAdminMessage(chatId, messageId, '<b>Sending broadcast via Backup Bot... Please wait.</b>');

  const { data: targetData, error: targetErr } = await supabase.rpc('admin_get_broadcast_targets', {
    p_filter: filter,
  });

  if (targetErr || !targetData) {
    await editAdminMessage(chatId, messageId, `<b>Broadcast failed loading targets:</b> ${escapeHtml(targetErr?.message || 'Error')}`);
    return;
  }

  const targets = (targetData.targets || []) as BroadcastTarget[];
  const unlinkedCount = Number(targetData.unlinked_count ?? 0);
  const totalMatching = Number(targetData.total_matching ?? targets.length + unlinkedCount);

  let batchResult;
  try {
    batchResult = await sendBroadcastBatch({ targets, text, delayMs: 50 });
  } catch (err) {
    await editAdminMessage(
      chatId,
      messageId,
      `<b>Broadcast aborted:</b> ${escapeHtml(err instanceof Error ? err.message : String(err))}`,
    );
    return;
  }

  await supabase.from('audit_logs').insert({
    gym_id: null,
    event_type: 'broadcast',
    actor: 'telegram_admin',
    metadata: {
      filter,
      total_matching: totalMatching,
      linked_count: targets.length,
      unlinked_count: unlinkedCount,
      delivered: batchResult.delivered,
      failed: batchResult.failed,
      failures: batchResult.failures.slice(0, 50),
      message_preview: text.slice(0, 500),
    },
  });

  const failureLines = batchResult.failures
    .slice(0, 10)
    .map((f) => `- ${escapeHtml(f.gym_name)}: ${escapeHtml(f.reason)}`);
  if (batchResult.failures.length > 10) {
    failureLines.push(`<i>...and ${batchResult.failures.length - 10} more</i>`);
  }

  const report = [
    '<b>Broadcast Delivery Report</b>',
    `<b>Audience:</b> ${escapeHtml(broadcastAudienceLabel(filter))}`,
    `<b>Delivered:</b> ${batchResult.delivered}`,
    `<b>Failed / Blocked:</b> ${batchResult.failed}`,
    `<b>Skipped (Unlinked):</b> ${unlinkedCount}`,
    ...(failureLines.length ? ['', '<b>Failures:</b>', ...failureLines] : []),
  ].join('\n');

  await editAdminMessage(chatId, messageId, report, { replyMarkup: mainMenuKeyboard() });
}

export async function handleActiveFlowText(
  supabase: SupabaseClient,
  chatId: string,
  text: string,
  state: BotStateRow,
): Promise<void> {
  const input = text.trim();

  if (state.flow === 'new_gym') {
    const p = { ...state.payload };
    switch (state.step) {
      case 'gym_name':
        if (input.length < 2) {
          await sendAdminMessage('Gym name must be at least 2 characters. Try again or send /cancel:');
          return;
        }
        p.name = input;
        await setBotState(supabase, chatId, 'new_gym', 'owner_name', p);
        await sendAdminMessage('<b>Step 2/6:</b> Enter <b>Owner Name</b> (or send <code>-</code> to skip):');
        return;

      case 'owner_name':
        p.owner_name = input === '-' ? '' : input;
        await setBotState(supabase, chatId, 'new_gym', 'phone', p);
        await sendAdminMessage('<b>Step 3/6:</b> Enter <b>Owner Phone</b> (or send <code>-</code> to skip):');
        return;

      case 'phone':
        p.phone = input === '-' ? '' : input;
        await setBotState(supabase, chatId, 'new_gym', 'email', p);
        await sendAdminMessage('<b>Step 4/6:</b> Enter <b>Login Email</b> for this gym:');
        return;

      case 'email':
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input)) {
          await sendAdminMessage('Invalid email address. Please enter a valid email:');
          return;
        }
        p.email = input.toLowerCase();
        await setBotState(supabase, chatId, 'new_gym', 'password', p);
        await sendAdminMessage('<b>Step 5/6:</b> Enter <b>Initial Password</b> (min 8 characters):');
        return;

      case 'password':
        if (input.length < 8) {
          await sendAdminMessage('Password must be at least 8 characters. Try again:');
          return;
        }
        p.password = input;
        await setBotState(supabase, chatId, 'new_gym', 'plan_type', p);
        await sendAdminMessage(
          [
            '<b>Step 6/6:</b> Choose <b>Subscription Plan</b>:',
            `<b>Gym:</b> ${escapeHtml(p.name)}`,
            `<b>Email:</b> <code>${escapeHtml(p.email)}</code>`,
          ].join('\n'),
          {
            replyMarkup: {
              inline_keyboard: [
                [{ text: 'Monthly (30d / 3d grace)', callback_data: 'ng:plan:monthly' }],
                [{ text: 'Quarterly (90d / 7d grace)', callback_data: 'ng:plan:quarterly' }],
                [{ text: 'Yearly (365d / 14d grace)', callback_data: 'ng:plan:yearly' }],
                [{ text: 'Cancel', callback_data: 'ng:cancel' }],
              ],
            },
          },
        );
        return;
    }
  }

  if (state.flow === 'broadcast' && state.step === 'await_message') {
    const filter = String(state.payload.filter || 'all');
    const linked = Number(state.payload.linked_count ?? 0);
    const unlinked = Number(state.payload.unlinked_count ?? 0);

    await setBotState(supabase, chatId, 'broadcast', 'confirm', {
      ...state.payload,
      message_text: input,
    });

    await sendAdminMessage(
      [
        '<b>Broadcast Preview &amp; Confirmation</b>',
        `<b>Audience:</b> ${escapeHtml(broadcastAudienceLabel(filter))}`,
        `<b>Reachable Linked Gyms:</b> ${linked}`,
        `<b>Unlinked Gyms (skipped):</b> ${unlinked}`,
        '',
        '<b>Message Preview:</b>',
        `<pre>${escapeHtml(input)}</pre>`,
        '',
        'Confirm delivery via the client Backup Bot?',
      ].join('\n'),
      {
        replyMarkup: {
          inline_keyboard: [
            [
              { text: `Confirm Send (${linked})`, callback_data: 'bc:confirm' },
              { text: 'Cancel', callback_data: 'bc:cancel' },
            ],
          ],
        },
      },
    );
    return;
  }

  if (state.flow === 'extend_custom') {
    const days = parseInt(input, 10);
    if (!Number.isFinite(days) || days <= 0 || days > 3650) {
      await sendAdminMessage('Please enter a valid positive number of days (1 to 3650), or /cancel:');
      return;
    }
    const gymId = String(state.payload.gym_id);
    await clearBotState(supabase, chatId);
    const { data, error } = await supabase.rpc('admin_extend_license', {
      p_gym_id: gymId,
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

  if (state.flow === 'grace_custom') {
    const days = parseInt(input, 10);
    if (!Number.isFinite(days) || days < 0 || days > 365) {
      await sendAdminMessage('Please enter grace period days (0 to 365), or /cancel:');
      return;
    }
    const gymId = String(state.payload.gym_id);
    await clearBotState(supabase, chatId);
    const { data, error } = await supabase.rpc('admin_set_grace_period', {
      p_gym_id: gymId,
      p_grace_days: days,
      p_actor: 'telegram_admin',
    });
    if (error || !data) {
      await sendAdminMessage(`<b>Failed to update grace:</b> ${escapeHtml(error?.message || 'Error')}`);
      return;
    }
    const card = formatGymCard(data as GymOverview);
    await sendAdminMessage(`<b>Grace period set to ${days} days</b>\n\n${card.text}`, { replyMarkup: card.reply_markup });
    return;
  }

  if (state.flow === 'reset_pass') {
    if (input.length < 8) {
      await sendAdminMessage('Password must be at least 8 characters. Try again or send /cancel:');
      return;
    }
    const gymId = String(state.payload.gym_id);
    const authUserId = String(state.payload.auth_user_id);
    const gymName = String(state.payload.gym_name || 'Gym');
    await clearBotState(supabase, chatId);

    const { error } = await supabase.auth.admin.updateUserById(authUserId, { password: input });
    if (error) {
      await sendAdminMessage(`<b>Password reset failed:</b> ${escapeHtml(error.message)}`);
      return;
    }

    await supabase.from('audit_logs').insert({
      gym_id: gymId,
      event_type: 'password_reset',
      actor: 'telegram_admin',
      metadata: { auth_user_id: authUserId },
    });

    await sendAdminMessage(
      `<b>Password updated for ${escapeHtml(gymName)}</b>\nUse the new credentials on next login/activation.`,
      { replyMarkup: mainMenuKeyboard() },
    );
  }
}
