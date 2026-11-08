'use strict';

function createReportsRepository(db) {
  return {
    getRevenue(payCond, params) {
      return db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE ${payCond}`).get(...params);
    },

    getExpenses(expCond, params) {
      return db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE ${expCond}`).get(...params);
    },

    expireOverdueActive() {
      return db.prepare("UPDATE subscriptions SET status = 'expired' WHERE DATE(end_date) < DATE('now', 'localtime') AND status = 'active'").run();
    },

    countActiveMembers() {
      return db.prepare("SELECT COUNT(DISTINCT client_id) as count FROM subscriptions WHERE status = 'active' AND DATE(end_date) >= DATE('now', 'localtime')").get();
    },

    countFrozenMembers() {
      return db.prepare("SELECT COUNT(DISTINCT client_id) as count FROM subscriptions WHERE status = 'frozen'").get();
    },

    countExpiredRecent() {
      return db.prepare(`
        SELECT COUNT(DISTINCT client_id) as count
        FROM subscriptions
        WHERE (status = 'expired' OR (status = 'active' AND DATE(end_date) < DATE('now', 'localtime')))
          AND DATE(end_date) >= DATE('now', '-30 days', 'localtime')
      `).get();
    },

    getTodayRevenue(today) {
      return db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE date(paid_at) = ?").get(today);
    },

    getMonthRevenue(monthStart) {
      return db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE date(paid_at) >= ?").get(monthStart);
    },

    countExpiringSoon7Days() {
      return db.prepare("SELECT COUNT(DISTINCT client_id) as count FROM subscriptions WHERE status = 'active' AND DATE(end_date) BETWEEN DATE('now', 'localtime') AND DATE('now', 'localtime', '+7 days')").get();
    },

    getPackageStats() {
      return db.prepare(`
        SELECT 
          p.title, 
          COUNT(s.id) as sales_count,
          COALESCE(SUM(s.price), 0) as total_revenue
        FROM packages p
        LEFT JOIN subscriptions s ON p.id = s.package_id
        GROUP BY p.id
        ORDER BY sales_count DESC
      `).all();
    },

    countTotalClients() {
      return db.prepare("SELECT COUNT(*) as count FROM clients").get();
    },

    countActiveSubscriptions() {
      return db.prepare("SELECT COUNT(DISTINCT client_id) as count FROM subscriptions WHERE status = 'active'").get();
    },

    countFrozenSubscriptions() {
      return db.prepare("SELECT COUNT(DISTINCT client_id) as count FROM subscriptions WHERE status = 'frozen'").get();
    },

    countExpiredSubscriptions() {
      return db.prepare("SELECT COUNT(DISTINCT client_id) as count FROM subscriptions WHERE status = 'expired'").get();
    },

    getEarliestDate() {
      return db.prepare(`
        SELECT MIN(date) as first_date FROM (
          SELECT date(paid_at) as date FROM payments
          UNION ALL
          SELECT date(expense_date) as date FROM expenses
          UNION ALL
          SELECT date(start_date) as date FROM subscriptions
        )
      `).get();
    },

    getMonthlyIncome(month) {
      return db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE strftime('%Y-%m', paid_at) = ?`).get(month);
    },

    getMonthlyExpenses(month) {
      return db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE strftime('%Y-%m', expense_date) = ?`).get(month);
    },

    getMonthlySubscriptionCount(month) {
      return db.prepare(`SELECT COUNT(id) as count FROM subscriptions WHERE strftime('%Y-%m', start_date) = ?`).get(month);
    },

    getMonthlyIncomeItems(month) {
      return db.prepare(`
        SELECT p.paid_at as date, c.name as client_name, p.type, p.amount, pk.title as package_title
        FROM payments p
        LEFT JOIN clients c ON p.client_id = c.id
        LEFT JOIN subscriptions s ON p.subscription_id = s.id
        LEFT JOIN packages pk ON s.package_id = pk.id
        WHERE strftime('%Y-%m', p.paid_at) = ?
        ORDER BY p.paid_at DESC
      `).all(month);
    },

    getMonthlyExpenseItems(month) {
      return db.prepare(`
        SELECT expense_date as date, category, description, amount, title
        FROM expenses
        WHERE strftime('%Y-%m', expense_date) = ?
        ORDER BY expense_date DESC
      `).all(month);
    }
  };
}

module.exports = { createReportsRepository };
