'use strict';

function normalizeDbTimestampToIso(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s) return null;

  let candidate = s;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    candidate = `${s}T00:00:00.000Z`;
  } else if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(s)) {
    candidate = `${s.replace(' ', 'T')}Z`;
  }

  const ms = Date.parse(candidate);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

function queryLatestDbTimestampUtc(db) {
  if (!db || typeof db.prepare !== 'function') return null;

  const sources = [
    ['checkins', 'checkin_time'],
    ['checkins', 'created_at'],
    ['check_ins', 'checkin_time'],
    ['payments', 'paid_at'],
    ['subscriptions', 'start_date'],
    ['subscriptions', 'created_at'],
    ['subscriptions', 'frozen_on'],
  ];

  let maxMs = 0;
  for (const [table, col] of sources) {
    try {
      const row = db.prepare(`SELECT MAX(${col}) AS max_ts FROM ${table}`).get();
      if (row && row.max_ts) {
        const iso = normalizeDbTimestampToIso(String(row.max_ts));
        if (iso) {
          const ms = Date.parse(iso);
          if (Number.isFinite(ms) && ms > maxMs) {
            maxMs = ms;
          }
        }
      }
    } catch {
      // Ignore missing optional tables/columns safely
    }
  }

  return maxMs > 0 ? new Date(maxMs).toISOString() : null;
}

module.exports = {
  normalizeDbTimestampToIso,
  queryLatestDbTimestampUtc,
};
