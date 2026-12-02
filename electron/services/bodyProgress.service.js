'use strict';
const { withTransaction } = require('../core/db/transaction');

function createBodyProgressService(deps) {
  const { db, repos } = deps;

  async function getByClient({ client_id }) {
    try {
      const entries = repos.bodyProgress.listByClient(client_id);
      return { success: true, entries };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function add({ client_id, weight_kg, notes, recorded_at, logged_at }) {
    try {
      const parsedWeight = parseFloat(weight_kg);
      if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
        return { error: 'Please enter a valid positive weight in kg.' };
      }

      const now = new Date();
      const pad2 = (n) => String(n).padStart(2, '0');
      const todayStr = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
      const defaultTs = `${todayStr} ${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;

      const rawDate = recorded_at || logged_at;
      const loggedAt = rawDate && String(rawDate).trim() ? String(rawDate).trim() : defaultTs;
      const loggedDate = loggedAt.slice(0, 10);

      const result = withTransaction(db, () => {
        const res = repos.bodyProgress.insert(
          client_id,
          parsedWeight,
          notes || null,
          loggedAt
        );

        const latest = typeof repos.bodyProgress.getLatestByClient === 'function'
          ? repos.bodyProgress.getLatestByClient(client_id)
          : null;

        // Sync client's weight_kg only if logged date is today or this is the newest entry
        if (loggedDate === todayStr || !latest || Number(latest.id) === Number(res.lastInsertRowid)) {
          repos.bodyProgress.updateClientWeight(client_id, parsedWeight);
        }

        return res.lastInsertRowid;
      });

      return { success: true, id: result };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function deleteEntry({ id }) {
    try {
      repos.bodyProgress.remove(id);
      return { success: true };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    getByClient,
    add,
    delete: deleteEntry
  };
}

module.exports = { createBodyProgressService };
