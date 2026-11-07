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

  async function add({ client_id, weight_kg, notes, recorded_at }) {
    try {
      const loggedAt = recorded_at || new Date().toISOString().replace('T', ' ').substring(0, 19);

      const result = withTransaction(db, () => {
        const res = repos.bodyProgress.insert(
          client_id,
          parseFloat(weight_kg),
          notes || null,
          loggedAt
        );

        // Update current weight in client record
        repos.bodyProgress.updateClientWeight(client_id, parseFloat(weight_kg));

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
