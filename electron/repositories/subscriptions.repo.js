'use strict';

function createSubscriptionsRepository(db) {
  return {
    getById(id) {
      return db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(id);
    },

    getActiveByClient(clientId) {
      return db.prepare(`
        SELECT s.*, p.title as package_title
        FROM subscriptions s
        LEFT JOIN packages p ON s.package_id = p.id
        WHERE s.client_id = ?
          AND s.status = 'active'
          AND (s.end_date IS NULL OR DATE(s.end_date) >= DATE('now', 'localtime'))
        ORDER BY s.end_date DESC, s.id DESC LIMIT 1
      `).get(clientId);
    },

    getFrozenByClient(clientId) {
      return db.prepare(`
        SELECT s.*, p.title as package_title
        FROM subscriptions s
        LEFT JOIN packages p ON s.package_id = p.id
        WHERE s.client_id = ? AND s.status = 'frozen'
        ORDER BY s.id DESC LIMIT 1
      `).get(clientId);
    },

    getLatestByClient(clientId) {
      return db.prepare(`
        SELECT s.*, p.title as package_title
        FROM subscriptions s
        LEFT JOIN packages p ON s.package_id = p.id
        WHERE s.client_id = ?
        ORDER BY s.end_date DESC, s.id DESC LIMIT 1
      `).get(clientId);
    },

    listHistoryByClient(clientId) {
      return db.prepare(`
        SELECT s.*, p.title as package_title,
         CASE
           WHEN s.status = 'frozen' THEN 'frozen'
           WHEN DATE(s.end_date) < DATE('now', 'localtime') THEN 'expired'
           ELSE s.status
         END as computed_status
        FROM subscriptions s
        LEFT JOIN packages p ON s.package_id = p.id
        WHERE s.client_id = ?
        ORDER BY s.id DESC
      `).all(clientId);
    },

    getPackageById(packageId) {
      try {
        return db.prepare('SELECT * FROM packages WHERE id = ?').get(packageId);
      } catch (e) {
        return null;
      }
    },

    getPlanById(planId) {
      try {
        return db.prepare('SELECT * FROM plans WHERE id = ?').get(planId);
      } catch (e) {
        return null;
      }
    },

    findPackageOrPlan(chosenId) {
      return this.getPackageById(chosenId) || this.getPlanById(chosenId);
    },

    findClientForCheckin(query) {
      return db.prepare(`
        SELECT * FROM clients
        WHERE client_code = ? OR phone = ? OR name LIKE ?
        LIMIT 1
      `).get(query, query, `%${query}%`);
    }
  };
}

module.exports = { createSubscriptionsRepository };
