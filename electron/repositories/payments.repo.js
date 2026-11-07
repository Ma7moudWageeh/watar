'use strict';

function createPaymentsRepository(db) {
  return {
    getAll(condition = '1=1', params = []) {
      return db.prepare(`
      SELECT 
        p.*,
        c.name as client_name,
        c.client_code,
        pkg.title as package_title
      FROM payments p
      LEFT JOIN clients c ON p.client_id = c.id
      LEFT JOIN subscriptions s ON p.subscription_id = s.id
      LEFT JOIN packages pkg ON s.package_id = pkg.id
      WHERE ${condition}
      ORDER BY p.paid_at DESC
    `).all(...params);
    },

    getByClient(clientId) {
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
    }
  };
}

module.exports = { createPaymentsRepository };
