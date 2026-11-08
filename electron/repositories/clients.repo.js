'use strict';

function createClientsRepository(db) {
  return {
    // Client code lookups
    getExistingClientCodes() {
      return db.prepare(`
        SELECT client_code 
        FROM clients 
        WHERE client_code IS NOT NULL AND client_code != ''
      `).all();
    },

    hasClientCode(code) {
      return Boolean(db.prepare('SELECT 1 FROM clients WHERE client_code = ?').get(code));
    },

    // Status derivation queries
    findLatestFrozenSub(clientId) {
      return db.prepare(
        "SELECT id, end_date, freeze_reason FROM subscriptions WHERE client_id = ? AND status = 'frozen' ORDER BY id DESC LIMIT 1"
      ).get(clientId);
    },

    findActiveSub(clientId, today) {
      return db.prepare(`
        SELECT id, end_date,
          CAST(julianday(DATE(end_date)) - julianday(DATE(?)) AS INT) as days_left
        FROM subscriptions
        WHERE client_id = ?
          AND (status = 'active' OR DATE(end_date) >= DATE(?))
          AND DATE(end_date) >= DATE(?)
        ORDER BY end_date DESC LIMIT 1
      `).get(today, clientId, today, today);
    },

    findLatestExpiredSub(clientId, today) {
      return db.prepare(`
        SELECT id, end_date,
          CAST(julianday(DATE(?)) - julianday(DATE(end_date)) AS INT) as days_since_expiry,
          CAST(julianday(DATE(end_date)) - julianday(DATE(?)) AS INT) as days_left
        FROM subscriptions
        WHERE client_id = ? AND end_date IS NOT NULL
        ORDER BY end_date DESC LIMIT 1
      `).get(today, today, clientId);
    },

    // clients:getAll queries
    findAllWithSubscription(searchClause = '', params = []) {
      const query = `
        SELECT 
          c.*,
          s.id AS current_subscription_id,
          s.end_date AS subscription_end,
          COALESCE(s.status, 'active') AS subscription_status,
          COALESCE(s.is_frozen, 0) AS subscription_is_frozen
        FROM clients c 
        LEFT JOIN subscriptions s ON s.id = (
          SELECT id FROM subscriptions 
          WHERE client_id = c.id 
          ORDER BY id DESC 
          LIMIT 1
        )
        ${searchClause}
        ORDER BY c.id DESC
      `;
      return db.prepare(query).all(...params);
    },

    findAllBasic(searchClause = '', params = []) {
      const query = searchClause
        ? `SELECT * FROM clients ${searchClause} ORDER BY id DESC`
        : `SELECT * FROM clients ORDER BY id DESC`;
      return db.prepare(query).all(...params);
    },

    countAll() {
      return db.prepare('SELECT COUNT(*) as count FROM clients').get();
    },

    findAllRaw() {
      return db.prepare('SELECT * FROM clients ORDER BY id DESC').all();
    },

    // clients:getStats queries
    findStatsClients() {
      try {
        return db.prepare('SELECT id, status, is_frozen FROM clients').all();
      } catch (e1) {
        try {
          return db.prepare('SELECT id, status FROM clients').all();
        } catch (e2) {
          return db.prepare('SELECT id FROM clients').all();
        }
      }
    },

    // clients:getById queries
    findById(id) {
      return db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
    },

    findFrozenSubById(clientId) {
      return db.prepare(`
        SELECT s.*, p.title as package_title,
          'frozen' as computed_status
        FROM subscriptions s
        LEFT JOIN packages p ON s.package_id = p.id
        WHERE s.client_id = ? AND s.status = 'frozen'
        ORDER BY s.id DESC LIMIT 1
      `).get(clientId);
    },

    findActiveSubById(clientId) {
      return db.prepare(`
        SELECT s.*, p.title as package_title,
          CASE
            WHEN DATE(s.end_date) < DATE('now', 'localtime') THEN 'expired'
            ELSE s.status
          END as computed_status
        FROM subscriptions s
        LEFT JOIN packages p ON s.package_id = p.id
        WHERE s.client_id = ?
          AND s.status = 'active'
          AND DATE(s.end_date) >= DATE('now', 'localtime')
        ORDER BY s.end_date DESC LIMIT 1
      `).get(clientId);
    },

    findMostRecentSubById(clientId) {
      return db.prepare(`
        SELECT s.*, p.title as package_title, 'expired' as computed_status
        FROM subscriptions s
        LEFT JOIN packages p ON s.package_id = p.id
        WHERE s.client_id = ?
        ORDER BY s.end_date DESC LIMIT 1
      `).get(clientId);
    },

    findSubscriptionHistory(clientId) {
      return db.prepare(`
        SELECT s.*, p.title as package_title,
         CASE
           WHEN s.status = 'frozen' THEN 'frozen'
           WHEN s.end_date IS NOT NULL AND DATE(s.end_date) < DATE('now', 'localtime') THEN 'expired'
           ELSE s.status
         END as computed_status
        FROM subscriptions s
        LEFT JOIN packages p ON s.package_id = p.id
        WHERE s.client_id = ?
        ORDER BY s.id DESC
      `).all(clientId);
    },

    findBodyProgress(clientId) {
      return db.prepare('SELECT * FROM body_progress WHERE client_id = ? ORDER BY logged_at DESC').all(clientId);
    },

    findPayments(clientId) {
      return db.prepare(`
        SELECT
          p.*,
          pkg.title as package_title,
          s.start_date as sub_start_date,
          s.end_date as sub_end_date
        FROM payments p
        LEFT JOIN subscriptions s ON p.subscription_id = s.id
        LEFT JOIN packages pkg ON s.package_id = pkg.id
        WHERE p.client_id = ?
        ORDER BY p.paid_at DESC
      `).all(clientId);
    },

    // clients:getPayments query
    findPaymentsByClient(clientId) {
      return db.prepare(`
        SELECT p.*, pkg.title as package_title
        FROM payments p
        LEFT JOIN subscriptions s ON p.subscription_id = s.id
        LEFT JOIN packages pkg ON s.package_id = pkg.id
        WHERE p.client_id = ?
        ORDER BY p.paid_at DESC
      `).all(clientId);
    },

    // clients:getTodayBirthdays query
    findClientsWithBirthDate() {
      return db.prepare(`
        SELECT id, client_code, name, phone, date_of_birth, profile_photo
        FROM clients
        WHERE date_of_birth IS NOT NULL AND date_of_birth != ''
        ORDER BY name ASC
      `).all();
    },

    // Photo lookup
    findPhotoById(clientId) {
      return db.prepare('SELECT profile_photo FROM clients WHERE id = ?').get(clientId);
    },

    // Plan / Package lookup
    findPlanById(planId) {
      return db.prepare('SELECT * FROM packages WHERE id = ?').get(planId)
        || db.prepare('SELECT * FROM plans WHERE id = ?').get(planId);
    },

    // Debt lookups
    findRemainingDebt(clientId) {
      return db.prepare('SELECT id, remaining_debt FROM clients WHERE id = ?').get(clientId);
    },

    findUnpaidSubscriptions(clientId) {
      return db.prepare(`
        SELECT id, remaining_amount, paid_amount 
        FROM subscriptions 
        WHERE client_id = ? AND remaining_amount > 0 
        ORDER BY created_at ASC
      `).all(clientId);
    }
  };
}

module.exports = { createClientsRepository };
