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
    },

    expireActiveSubscriptions(clientId) {
      return db.prepare("UPDATE subscriptions SET status = 'expired' WHERE client_id = ? AND status = 'active'").run(clientId);
    },

    insertSubscription(data) {
      const {
        clientId,
        packageId,
        planId,
        startDate,
        endDate,
        durationDays,
        price,
        paidAmount,
        remainingAmount,
        status = 'active'
      } = data;
      const chosenPlanId = planId !== undefined ? planId : null;
      return db.prepare(`
        INSERT INTO subscriptions (
          client_id, package_id, plan_id, start_date, end_date, duration_days,
          price, paid_amount, remaining_amount, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        clientId,
        packageId,
        chosenPlanId,
        startDate,
        endDate,
        durationDays,
        price,
        paidAmount,
        remainingAmount,
        status
      );
    },

    updateSubscription(id, data) {
      const {
        packageId,
        planId,
        startDate,
        endDate,
        durationDays,
        price,
        paidAmount,
        remainingAmount,
        status
      } = data;
      return db.prepare(`
        UPDATE subscriptions
        SET package_id = ?,
            plan_id = ?,
            start_date = ?,
            end_date = ?,
            duration_days = ?,
            price = ?,
            paid_amount = ?,
            remaining_amount = ?,
            status = ?
        WHERE id = ?
      `).run(
        packageId,
        planId || packageId,
        startDate,
        endDate,
        durationDays,
        price,
        paidAmount,
        remainingAmount,
        status,
        id
      );
    },

    updateSubscriptionFreeze(subId, data) {
      const {
        freezeDate,
        frozenOn,
        freezeReason,
        freezeMode,
        freezeEndDate
      } = data;
      return db.prepare(`
        UPDATE subscriptions
        SET status = 'frozen',
            is_frozen = 1,
            freeze_date = ?,
            frozen_on = ?,
            freeze_reason = ?,
            freeze_mode = ?,
            freeze_end_date = ?
        WHERE id = ?
      `).run(
        freezeDate,
        frozenOn || freezeDate,
        freezeReason,
        freezeMode,
        freezeEndDate || null,
        subId
      );
    },

    updateSubscriptionUnfreeze(subId, data) {
      const { endDate, totalFrozenDays } = data;
      return db.prepare(`
        UPDATE subscriptions
        SET status = 'active',
            is_frozen = 0,
            end_date = ?,
            frozen_days = ?,
            freeze_date = NULL,
            frozen_on = NULL,
            freeze_end_date = NULL,
            freeze_reason = NULL,
            freeze_mode = NULL
        WHERE id = ?
      `).run(endDate, totalFrozenDays, subId);
    },

    deleteSubscription(subId) {
      return db.prepare('DELETE FROM subscriptions WHERE id = ?').run(subId);
    },

    updateClientOnSubscription(clientId, data) {
      const {
        startDate,
        endDate,
        status = 'active',
        isFrozen = 0,
        remainingDebt
      } = data;
      if (startDate === null && endDate === null) {
        return db.prepare(`
          UPDATE clients
          SET start_date = NULL,
              end_date = NULL,
              status = 'active',
              is_frozen = 0,
              remaining_debt = ?
          WHERE id = ?
        `).run(remainingDebt !== undefined ? remainingDebt : 0, clientId);
      }
      return db.prepare(`
        UPDATE clients
        SET start_date = ?,
            end_date = ?,
            status = ?,
            is_frozen = ?,
            remaining_debt = ?
        WHERE id = ?
      `).run(startDate, endDate, status, isFrozen ? 1 : 0, remainingDebt !== undefined ? remainingDebt : 0, clientId);
    },

    updateClientOnCreate(clientId, startDate, endDate) {
      return db.prepare(`
        UPDATE clients 
        SET start_date = ?, end_date = ?, status = 'active',
            remaining_debt = (
              SELECT COALESCE(SUM(remaining_amount), 0) 
              FROM subscriptions 
              WHERE client_id = ?
            )
        WHERE id = ?
      `).run(startDate, endDate, clientId, clientId);
    },

    updateClientOnRenew(clientId, endDateStr) {
      return db.prepare(`
        UPDATE clients 
        SET end_date = CASE 
                         WHEN end_date IS NULL OR end_date < ? THEN ? 
                         ELSE end_date 
                       END,
            status = 'active',
            remaining_debt = (
              SELECT COALESCE(SUM(remaining_amount), 0) 
              FROM subscriptions 
              WHERE client_id = ?
            )
        WHERE id = ?
      `).run(endDateStr, endDateStr, clientId, clientId);
    },

    updateClientOnFreeze(clientId) {
      return db.prepare(`
        UPDATE clients
        SET status = 'frozen',
            is_frozen = 1
        WHERE id = ?
      `).run(clientId);
    },

    updateClientOnUnfreeze(clientId, endDate) {
      return db.prepare(`
        UPDATE clients
        SET status = 'active',
            is_frozen = 0,
            end_date = ?
        WHERE id = ?
      `).run(endDate, clientId);
    },

    getRemainingDebt(clientId) {
      const row = db.prepare(`
        SELECT COALESCE(SUM(remaining_amount), 0) AS total_debt
        FROM subscriptions
        WHERE client_id = ?
      `).get(clientId);
      return row ? row.total_debt : 0;
    },

    findLatestPaymentBySub(subId) {
      return db.prepare('SELECT id FROM payments WHERE subscription_id = ? ORDER BY id DESC LIMIT 1').get(subId);
    },

    findPaymentsBySub(subId) {
      return db.prepare('SELECT * FROM payments WHERE subscription_id = ?').all(subId);
    },

    insertPayment(data) {
      const { clientId, subscriptionId, amount, type = 'subscription', note = '' } = data;
      return db.prepare(`
        INSERT INTO payments (client_id, subscription_id, amount, type, note)
        VALUES (?, ?, ?, ?, ?)
      `).run(clientId, subscriptionId, amount, type, note);
    },

    updatePayment(id, data) {
      const { amount, note } = data;
      return db.prepare(`
        UPDATE payments
        SET amount = ?,
            note = COALESCE(?, note)
        WHERE id = ?
      `).run(amount, note, id);
    },

    deletePaymentsBySub(subId) {
      return db.prepare('DELETE FROM payments WHERE subscription_id = ?').run(subId);
    },

    findLatestTransactionBySub(subId) {
      return db.prepare('SELECT id FROM transactions WHERE subscription_id = ? ORDER BY id DESC LIMIT 1').get(subId);
    },

    findLatestTransactionByClientAndAmount(clientId, amount) {
      return db.prepare(`
        SELECT id FROM transactions
        WHERE client_id = ? AND amount = ?
        ORDER BY id DESC LIMIT 1
      `).get(clientId, amount);
    },

    insertTransaction(data) {
      const {
        clientId,
        subscriptionId,
        type = 'INCOME',
        amount,
        category = 'MEMBERSHIP',
        notes = ''
      } = data;
      try {
        return db.prepare(`
          INSERT INTO transactions (client_id, subscription_id, type, amount, category, date, notes)
          VALUES (?, ?, ?, ?, ?, date('now', 'localtime'), ?)
        `).run(clientId, subscriptionId, type, amount, category, notes);
      } catch (e) {
        try {
          return db.prepare(`
            INSERT INTO transactions (client_id, type, amount, category, date, notes)
            VALUES (?, ?, ?, 'MEMBERSHIP', date('now', 'localtime'), ?)
          `).run(clientId, amount, type, notes);
        } catch (e2) {
          return null;
        }
      }
    },

    updateTransaction(id, data) {
      const { amount, notes, subscriptionId } = data;
      if (subscriptionId !== undefined) {
        return db.prepare(`
          UPDATE transactions
          SET amount = ?,
              subscription_id = ?,
              notes = COALESCE(?, notes)
          WHERE id = ?
        `).run(amount, subscriptionId, notes, id);
      }
      return db.prepare(`
        UPDATE transactions
        SET amount = ?,
            notes = COALESCE(?, notes)
        WHERE id = ?
      `).run(amount, notes, id);
    },

    deleteTransactionsBySub(subId) {
      return db.prepare('DELETE FROM transactions WHERE subscription_id = ?').run(subId);
    },

    deleteTransactionsByClientAndCreatedAt(clientId, createdAt) {
      return db.prepare('DELETE FROM transactions WHERE client_id = ? AND created_at = ?').run(clientId, createdAt);
    },

    deleteTransactionById(id) {
      return db.prepare('DELETE FROM transactions WHERE id = ?').run(id);
    }
  };
}

module.exports = { createSubscriptionsRepository };
