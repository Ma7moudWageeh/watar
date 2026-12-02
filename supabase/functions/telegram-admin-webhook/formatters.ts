import { escapeHtml } from '../_shared/telegram.ts';

export interface GymOverview {
  gym_id: string;
  auth_user_id: string | null;
  email: string;
  name: string;
  owner_name: string;
  phone: string;
  telegram_chat_id: string | null;
  telegram_linked_at: string | null;
  notes: string;
  created_at: string;
  license: {
    id: string;
    plan_type: string;
    status: string;
    effective_status: string;
    in_grace: boolean;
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
}

export function fmtDate(iso?: string | null): string {
  if (!iso) return 'N/A';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

export function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: 'Stats', callback_data: 'm:stats' },
        { text: 'Gyms List', callback_data: 'm:gyms:0' },
      ],
      [
        { text: '+ New Gym', callback_data: 'm:new' },
        { text: 'Broadcast', callback_data: 'm:bc' },
      ],
      [
        { text: 'Recent Logs', callback_data: 'm:logs' },
      ],
    ],
  };
}

export function mainMenuText(): string {
  return [
    '<b>Gym Pro SaaS Control Center</b>',
    '',
    '<b>Quick Commands:</b>',
    '/stats - Portfolio overview',
    '/gyms - Browse registered gyms',
    '/gym &lt;query&gt; - Search gym by name, email, phone, or ID',
    '/new_gym - Onboard a new gym + license',
    '/extend &lt;query&gt; &lt;days&gt; - Add days to subscription',
    '/grace &lt;query&gt; &lt;days&gt; - Set custom grace period',
    '/freeze &lt;query&gt; | /unfreeze &lt;query&gt;',
    '/suspend &lt;query&gt; | /activate &lt;query&gt;',
    '/unlink &lt;query&gt; - Clear active PC lock',
    '/reset_transfers &lt;query&gt; - Reset monthly transfers',
    '/reset_pass &lt;query&gt; [pass] - Reset login password',
    '/logs [query] - View audit logs',
    '/broadcast - Message synced gyms via Backup Bot',
    '/cancel - Cancel active wizard',
  ].join('\n');
}

export function formatStatsText(stats: Record<string, unknown>): string {
  return [
    '<b>Gym Pro Portfolio Stats</b>',
    '',
    `<b>Total Gyms:</b> ${stats.total_gyms ?? 0}`,
    `<b>Active:</b> ${stats.active_count ?? 0} (In Grace: ${stats.grace_count ?? 0})`,
    `<b>Expiring Soon (&lt;= 5d):</b> ${stats.expiring_soon_count ?? 0}`,
    `<b>Frozen:</b> ${stats.frozen_count ?? 0}`,
    `<b>Suspended:</b> ${stats.suspended_count ?? 0}`,
    `<b>Expired:</b> ${stats.expired_count ?? 0}`,
    '',
    `<b>Active PC Sessions:</b> ${stats.active_sessions_count ?? 0}`,
    `<b>10d Silent Offline:</b> ${stats.silent_offline_10d_count ?? 0}`,
    `<b>Telegram Linked:</b> ${stats.telegram_linked_count ?? 0} | <b>Unlinked:</b> ${stats.telegram_unlinked_count ?? 0}`,
    '',
    `<i>Server UTC: ${escapeHtml(fmtDate(stats.server_utc as string))}</i>`,
  ].join('\n');
}

export function formatGymCard(g: GymOverview): { text: string; reply_markup: unknown } {
  const lic = g.license;
  const sess = g.active_session;
  const eff = lic?.effective_status || 'none';
  const graceTag = lic?.in_grace ? ' (IN GRACE)' : '';

  const lines = [
    `<b>${escapeHtml(g.name)}</b>`,
    `<b>ID:</b> <code>${escapeHtml(g.gym_id)}</code>`,
    `<b>Owner:</b> ${escapeHtml(g.owner_name || 'N/A')} | <b>Phone:</b> ${escapeHtml(g.phone || 'N/A')}`,
    `<b>Login Email:</b> <code>${escapeHtml(g.email || 'N/A')}</code>`,
    `<b>Telegram Sync:</b> ${g.telegram_chat_id ? `<code>${escapeHtml(g.telegram_chat_id)}</code>` : 'Not linked'}`,
    '',
  ];

  if (lic) {
    lines.push(
      `<b>Plan:</b> ${escapeHtml(lic.plan_type)} | <b>Status:</b> <b>${escapeHtml(eff.toUpperCase())}${graceTag}</b>`,
      `<b>Sub Ends:</b> <code>${escapeHtml(fmtDate(lic.subscription_ends_at))}</code>`,
      `<b>Grace Period:</b> ${lic.grace_period_days} days`,
      `<b>Transfers Used:</b> ${lic.transfers_used_count}/${lic.max_transfers_per_month} (30d window)`,
    );
    if (lic.frozen_at) {
      lines.push(`<b>Frozen Since:</b> <code>${escapeHtml(fmtDate(lic.frozen_at))}</code>`);
    }
  } else {
    lines.push('<b>License:</b> None');
  }

  lines.push('');
  if (sess) {
    lines.push(
      `<b>Active PC:</b> ${escapeHtml(sess.device_label || 'Unnamed')}`,
      `<b>Last Heartbeat:</b> <code>${escapeHtml(fmtDate(sess.last_heartbeat_at))}</code> (v${escapeHtml(sess.last_app_version || '?')})`,
    );
  } else {
    lines.push('<b>Active PC:</b> None (Ready for activation)');
  }

  const gid = g.gym_id;
  const isFrozen = lic?.status === 'frozen';
  const isSuspended = lic?.status === 'suspended';

  const rows: Array<Array<{ text: string; callback_data: string }>> = [
    [
      { text: '+30d', callback_data: `g:ext30:${gid}` },
      { text: '+90d', callback_data: `g:ext90:${gid}` },
      { text: 'Custom Days', callback_data: `g:extc:${gid}` },
      { text: 'Set Grace', callback_data: `g:grace:${gid}` },
    ],
    [
      isFrozen
        ? { text: 'Unfreeze', callback_data: `g:unfrz:${gid}` }
        : { text: 'Freeze', callback_data: `g:frz:${gid}` },
      isSuspended
        ? { text: 'Reactivate', callback_data: `g:act:${gid}` }
        : { text: 'Suspend', callback_data: `g:susp:${gid}` },
    ],
    [
      { text: 'Unlink PC', callback_data: `g:unlnk:${gid}` },
      { text: 'Reset Transfers', callback_data: `g:rsttr:${gid}` },
    ],
    [
      { text: 'Reset Password', callback_data: `g:pass:${gid}` },
      { text: 'Audit Logs', callback_data: `g:logs:${gid}` },
    ],
    [
      { text: 'Refresh', callback_data: `g:open:${gid}` },
      { text: 'Main Menu', callback_data: 'm:menu' },
    ],
  ];

  return {
    text: lines.join('\n'),
    reply_markup: { inline_keyboard: rows },
  };
}

export function broadcastAudienceLabel(filter: string): string {
  switch (filter) {
    case 'all': return 'All Linked Gyms';
    case 'active': return 'Active Only';
    case 'expiring_soon': return 'Expiring Soon (<= 5d & Grace)';
    case 'frozen': return 'Frozen Gyms';
    case 'suspended': return 'Suspended Gyms';
    default: return filter;
  }
}

export function broadcastFilterKeyboard() {
  return {
    inline_keyboard: [
      [{ text: 'All Linked Gyms', callback_data: 'bc:f:all' }],
      [
        { text: 'Active Only', callback_data: 'bc:f:active' },
        { text: 'Expiring Soon (<= 5d)', callback_data: 'bc:f:expiring_soon' },
      ],
      [
        { text: 'Frozen', callback_data: 'bc:f:frozen' },
        { text: 'Suspended', callback_data: 'bc:f:suspended' },
      ],
      [{ text: 'Cancel', callback_data: 'bc:cancel' }],
    ],
  };
}
