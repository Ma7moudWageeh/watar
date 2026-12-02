'use strict';

function createBodyProgressRepository(db) {
  return {
    listByClient(clientId) {
      return db.prepare(`
      SELECT * FROM body_progress 
      WHERE client_id = ? 
      ORDER BY DATE(logged_at) DESC, id DESC
    `).all(clientId);
    },

    getLatestByClient(clientId) {
      return db.prepare(`
      SELECT id, weight_kg, logged_at FROM body_progress
      WHERE client_id = ?
      ORDER BY DATE(logged_at) DESC, id DESC
      LIMIT 1
    `).get(clientId);
    },

    insert(clientId, weightKg, notes, loggedAt) {
      return db.prepare(`
        INSERT INTO body_progress (client_id, weight_kg, notes, logged_at)
        VALUES (?, ?, ?, ?)
      `).run(clientId, weightKg, notes, loggedAt);
    },

    updateClientWeight(clientId, weightKg) {
      return db.prepare(`
        UPDATE clients SET weight_kg = ? WHERE id = ?
      `).run(weightKg, clientId);
    },

    remove(id) {
      return db.prepare('DELETE FROM body_progress WHERE id = ?').run(id);
    }
  };
}

module.exports = { createBodyProgressRepository };
