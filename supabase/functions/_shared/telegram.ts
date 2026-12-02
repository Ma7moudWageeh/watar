export interface BroadcastTarget {
  gym_id: string;
  gym_name: string;
  telegram_chat_id: string;
}

export interface BroadcastFailure {
  gym_id: string;
  gym_name: string;
  telegram_chat_id: string;
  reason: string;
}

export interface BroadcastBatchResult {
  delivered: number;
  failed: number;
  failures: BroadcastFailure[];
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callTelegramApi(
  botToken: string,
  method: string,
  body: Record<string, unknown>,
): Promise<{ ok: boolean; error_code?: number; description?: string; result?: unknown; parameters?: { retry_after?: number } }> {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  try {
    return await res.json();
  } catch {
    return { ok: false, error_code: res.status, description: `HTTP ${res.status}` };
  }
}

export function getAdminBotConfig(): { botToken: string; adminChatId: string } {
  const botToken = (Deno.env.get('TELEGRAM_ADMIN_BOT_TOKEN') || '').trim();
  const adminChatId = (Deno.env.get('TELEGRAM_ADMIN_CHAT_ID') || '').trim();
  if (!botToken || !adminChatId) {
    throw new Error('Missing TELEGRAM_ADMIN_BOT_TOKEN or TELEGRAM_ADMIN_CHAT_ID');
  }
  return { botToken, adminChatId };
}

export async function sendAdminMessage(
  text: string,
  options: {
    chatId?: string;
    parseMode?: 'HTML' | 'Markdown' | null;
    replyMarkup?: unknown;
  } = {},
): Promise<boolean> {
  const { botToken, adminChatId } = getAdminBotConfig();
  const payload: Record<string, unknown> = {
    chat_id: options.chatId || adminChatId,
    text,
    disable_web_page_preview: true,
  };
  if (options.parseMode !== null) {
    payload.parse_mode = options.parseMode || 'HTML';
  }
  if (options.replyMarkup) {
    payload.reply_markup = options.replyMarkup;
  }
  const resp = await callTelegramApi(botToken, 'sendMessage', payload);
  return resp.ok === true;
}

export async function editAdminMessage(
  chatId: string,
  messageId: number,
  text: string,
  options: {
    parseMode?: 'HTML' | 'Markdown' | null;
    replyMarkup?: unknown;
  } = {},
): Promise<boolean> {
  const { botToken } = getAdminBotConfig();
  const payload: Record<string, unknown> = {
    chat_id: chatId,
    message_id: messageId,
    text,
    disable_web_page_preview: true,
  };
  if (options.parseMode !== null) {
    payload.parse_mode = options.parseMode || 'HTML';
  }
  if (options.replyMarkup) {
    payload.reply_markup = options.replyMarkup;
  }
  const resp = await callTelegramApi(botToken, 'editMessageText', payload);
  return resp.ok === true;
}

export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string,
  showAlert = false,
): Promise<void> {
  const { botToken } = getAdminBotConfig();
  await callTelegramApi(botToken, 'answerCallbackQuery', {
    callback_query_id: callbackQueryId,
    text: text || '',
    show_alert: showAlert,
  });
}

// Safe best-effort alert dispatchers so client Edge Functions never fail if Telegram is unreachable
export async function sendTransferAlert(params: {
  gymName: string;
  gymId: string;
  previousDevice: string;
  newDevice: string;
  remainingTransfers: number;
  maxTransfers: number;
}): Promise<void> {
  try {
    const text = [
      '<b>Device Transfer Completed</b>',
      `<b>Gym:</b> ${escapeHtml(params.gymName)}`,
      `<b>Previous PC:</b> ${escapeHtml(params.previousDevice || 'Unknown')}`,
      `<b>New PC:</b> ${escapeHtml(params.newDevice || 'Unknown')}`,
      `<b>Remaining Monthly Transfers:</b> ${params.remainingTransfers}/${params.maxTransfers}`,
      `<code>${escapeHtml(params.gymId)}</code>`,
    ].join('\n');
    await sendAdminMessage(text);
  } catch (err) {
    console.warn('[telegram] sendTransferAlert failed:', err);
  }
}

export async function sendClockStrikeAlert(params: {
  gymName: string;
  gymId: string;
  strikeCount: number;
  detectedUtc: string;
  maxSeenUtc: string;
  appVersion: string;
}): Promise<void> {
  try {
    const lockedNote = params.strikeCount >= 2 ? ' (LOCKED - Online sync required)' : ' (Warning strike)';
    const text = [
      `<b>Clock Rollback Alert${escapeHtml(lockedNote)}</b>`,
      `<b>Gym:</b> ${escapeHtml(params.gymName)}`,
      `<b>Strike:</b> ${params.strikeCount}/2`,
      `<b>Detected OS UTC:</b> <code>${escapeHtml(params.detectedUtc || 'unknown')}</code>`,
      `<b>Stored Max UTC:</b> <code>${escapeHtml(params.maxSeenUtc || 'unknown')}</code>`,
      `<b>App Version:</b> ${escapeHtml(params.appVersion || 'unknown')}`,
      `<code>${escapeHtml(params.gymId)}</code>`,
    ].join('\n');
    await sendAdminMessage(text);
  } catch (err) {
    console.warn('[telegram] sendClockStrikeAlert failed:', err);
  }
}

export async function sendExpiryWarningAlert(params: {
  gymName: string;
  gymId: string;
  endsAt: string;
  daysRemaining: number;
  inGrace: boolean;
}): Promise<void> {
  try {
    const headline = params.inGrace
      ? '<b>Subscription In Grace Period</b>'
      : `<b>Subscription Expiring Soon (${params.daysRemaining}d left)</b>`;
    const text = [
      headline,
      `<b>Gym:</b> ${escapeHtml(params.gymName)}`,
      `<b>Subscription Ends:</b> <code>${escapeHtml(params.endsAt)}</code>`,
      `<code>${escapeHtml(params.gymId)}</code>`,
    ].join('\n');
    await sendAdminMessage(text);
  } catch (err) {
    console.warn('[telegram] sendExpiryWarningAlert failed:', err);
  }
}

export async function sendSilentOfflineAlert(params: {
  gymName: string;
  gymId: string;
  lastHeartbeatAt: string;
  daysSilent: number;
  deviceLabel: string;
}): Promise<void> {
  try {
    const text = [
      `<b>10-Day Silent Offline Warning (${params.daysSilent}d silent)</b>`,
      `<b>Gym:</b> ${escapeHtml(params.gymName)}`,
      `<b>Device:</b> ${escapeHtml(params.deviceLabel || 'Unknown')}`,
      `<b>Last Heartbeat:</b> <code>${escapeHtml(params.lastHeartbeatAt)}</code>`,
      '<i>Note: 14-day offline lease expires soon unless client connects online.</i>',
      `<code>${escapeHtml(params.gymId)}</code>`,
    ].join('\n');
    await sendAdminMessage(text);
  } catch (err) {
    console.warn('[telegram] sendSilentOfflineAlert failed:', err);
  }
}

/**
 * Client broadcast delivery using the Backup Bot token strictly via sendMessage ONLY.
 * NEVER register a webhook or call getUpdates on TELEGRAM_BACKUP_BOT_TOKEN.
 */
export async function sendBroadcastBatch(params: {
  targets: BroadcastTarget[];
  text: string;
  botToken?: string;
  delayMs?: number;
}): Promise<BroadcastBatchResult> {
  const token = (params.botToken || Deno.env.get('TELEGRAM_BACKUP_BOT_TOKEN') || '').trim();
  if (!token) {
    throw new Error('Missing TELEGRAM_BACKUP_BOT_TOKEN secret');
  }

  const delayMs = params.delayMs ?? 50;
  let delivered = 0;
  let failed = 0;
  const failures: BroadcastFailure[] = [];

  for (let i = 0; i < params.targets.length; i++) {
    const target = params.targets[i];
    const chatId = String(target.telegram_chat_id || '').trim();

    if (!chatId) {
      failed++;
      failures.push({
        gym_id: target.gym_id,
        gym_name: target.gym_name,
        telegram_chat_id: '',
        reason: 'Empty telegram_chat_id',
      });
      continue;
    }

    try {
      let resp = await callTelegramApi(token, 'sendMessage', {
        chat_id: chatId,
        text: params.text,
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
      });

      // Fallback to plain text if Telegram rejects unescaped Markdown entities
      if (!resp.ok && resp.error_code === 400 && (resp.description || '').toLowerCase().includes("can't parse entities")) {
        resp = await callTelegramApi(token, 'sendMessage', {
          chat_id: chatId,
          text: params.text,
          disable_web_page_preview: true,
        });
      }

      if (resp.ok) {
        delivered++;
      } else {
        failed++;
        failures.push({
          gym_id: target.gym_id,
          gym_name: target.gym_name,
          telegram_chat_id: chatId,
          reason: `${resp.error_code || ''} ${resp.description || 'Send failed'}`.trim(),
        });
      }
    } catch (err) {
      failed++;
      failures.push({
        gym_id: target.gym_id,
        gym_name: target.gym_name,
        telegram_chat_id: chatId,
        reason: err instanceof Error ? err.message : String(err),
      });
    }

    if (i < params.targets.length - 1 && delayMs > 0) {
      await sleep(delayMs);
    }
  }

  return { delivered, failed, failures };
}
