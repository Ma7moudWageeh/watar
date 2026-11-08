'use strict';

function createReceiptRepository(db) {
  return {
    getPaymentDetailsForReceipt(paymentId) {
      try {
        return db.prepare(`
          SELECT p.*, s.start_date as sub_start, s.end_date as sub_end, pkg.title as pkg_title,
                 c.id as c_id, c.name as c_name, c.phone as c_phone, c.date_of_birth as c_dob,
                 c.weight_kg as c_weight, c.area as c_area, c.client_code as c_code
          FROM payments p
          LEFT JOIN subscriptions s ON p.subscription_id = s.id
          LEFT JOIN packages pkg ON s.package_id = pkg.id
          LEFT JOIN clients c ON p.client_id = c.id
          WHERE p.id = ?
        `).get(paymentId);
      } catch (e) {
        return null;
      }
    },

    getClientForReceipt(clientId, clientCode) {
      try {
        return db.prepare('SELECT * FROM clients WHERE id = ? OR client_code = ?').get(clientId || 0, clientCode || '');
      } catch (e) {
        return null;
      }
    }
  };
}

module.exports = { createReceiptRepository };
