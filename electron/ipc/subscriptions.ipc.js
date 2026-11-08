const { ipcMain } = require('electron');
const db = require('../db');
const { getContainer } = require('../bootstrap/container');

function getLocalDateStr(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().split('T')[0];
}

ipcMain.handle('subscriptions:create', async (event, args = {}) => {
  return getContainer().services.subscriptions.create(args);
});

ipcMain.handle('subscriptions:renew', async (event, args = {}) => {
  return getContainer().services.subscriptions.renew(args);
});

ipcMain.handle('subscriptions:freeze', async (event, args = {}) => {
  return getContainer().services.subscriptions.freeze(args);
});

function daysBetween(fromDateStr, toDateStr) {
  const from = new Date(fromDateStr + 'T00:00:00');
  const to = new Date(toDateStr + 'T00:00:00');
  const diff = Math.floor((to - from) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
}

function applyUnfreeze(sub) {
  return db.unfreezeSubscriptionRecord(db, sub, new Date().toISOString().split('T')[0]);
}

ipcMain.handle('subscriptions:unfreeze', async (event, args = {}) => {
  return getContainer().services.subscriptions.unfreeze(args);
});

ipcMain.handle('subscriptions:checkIn', async (event, args = {}) => {
  return getContainer().services.subscriptions.checkIn(args);
});

ipcMain.handle('checkin:create', async (event, args = {}) => {
  return getContainer().services.subscriptions.createCheckin(args);
});


ipcMain.handle('subscriptions:getHistory', async (event, args = {}) => {
  return getContainer().services.subscriptions.getHistory(args);
});

ipcMain.handle('subscriptions:update', async (event, args = {}) => {
  return getContainer().services.subscriptions.update(args);
});

ipcMain.handle('subscriptions:delete', async (event, args = {}) => {
  try {
    const { clientId, client_id, subscriptionId, subscription_id, id, userRole, role } = (args && typeof args === 'object') ? args : {};
    const subId = subscriptionId || id || subscription_id;
    if (!subId) return { success: false, error: 'Subscription ID is required' };

    // RBAC Security Gate: Only 'owner' can delete subscriptions.
    // If role is 'reception' (or anything other than owner), reject immediately.
    const effectiveRole = (userRole || role || '').toLowerCase();
    if (effectiveRole !== 'owner') {
      return { success: false, error: 'Unauthorized: Only gym owners can delete subscriptions' };
    }

    const runVoid = db.transaction(() => {
      // 1. Fetch subscription details to know what to deduct
      const sub = db.prepare(`SELECT * FROM subscriptions WHERE id = ?`).get(subId);
      if (!sub) throw new Error('Subscription not found');
      const targetClientId = clientId || client_id || sub.client_id;

      // 2. Delete associated transactions (created around this subscription)
      try {
        db.prepare(`DELETE FROM transactions WHERE subscription_id = ?`).run(subId);
      } catch (e) {
        try {
          db.prepare(`DELETE FROM transactions WHERE client_id = ? AND created_at = ?`).run(targetClientId, sub.created_at);
        } catch (e2) {}
      }

      // Also clean up any transactions matching payments of this subscription
      try {
        const payments = db.prepare(`SELECT * FROM payments WHERE subscription_id = ?`).all(subId);
        for (const p of payments) {
          try {
            const tx = db.prepare(`
              SELECT id FROM transactions 
              WHERE client_id = ? AND amount = ? 
              ORDER BY id DESC LIMIT 1
            `).get(targetClientId, p.amount);
            if (tx) {
              db.prepare(`DELETE FROM transactions WHERE id = ?`).run(tx.id);
            }
          } catch (e) {}
        }
      } catch (e) {}

      // Delete payments
      db.prepare(`DELETE FROM payments WHERE subscription_id = ?`).run(subId);

      // 3. Delete the subscription itself
      db.prepare(`DELETE FROM subscriptions WHERE id = ?`).run(subId);

      // 4. Recalculate client remaining debt
      const debtAgg = db.prepare(`
        SELECT COALESCE(SUM(remaining_amount), 0) AS total_debt 
        FROM subscriptions 
        WHERE client_id = ?
      `).get(targetClientId);
      const newDebt = debtAgg ? debtAgg.total_debt : 0;

      // 5. Rollback client start_date, end_date, and status to the latest remaining valid subscription (if any)
      const frozenSub = db.prepare(`
        SELECT * FROM subscriptions 
        WHERE client_id = ? AND status = 'frozen' 
        ORDER BY id DESC LIMIT 1
      `).get(targetClientId);

      const today = getLocalDateStr();
      if (frozenSub) {
        db.prepare(`
          UPDATE clients 
          SET start_date = ?, end_date = ?, status = 'frozen', is_frozen = 1, remaining_debt = ? 
          WHERE id = ?
        `).run(frozenSub.start_date, frozenSub.end_date, newDebt, targetClientId);
      } else {
        const activeSub = db.prepare(`
          SELECT * FROM subscriptions 
          WHERE client_id = ? 
            AND status = 'active' 
            AND (end_date IS NULL OR DATE(end_date) >= DATE('now', 'localtime'))
          ORDER BY end_date DESC, id DESC 
          LIMIT 1
        `).get(targetClientId);

        if (activeSub) {
          db.prepare(`
            UPDATE clients 
            SET start_date = ?, end_date = ?, status = 'active', is_frozen = 0, remaining_debt = ? 
            WHERE id = ?
          `).run(activeSub.start_date, activeSub.end_date, newDebt, targetClientId);
        } else {
          const previousSub = db.prepare(`
            SELECT * FROM subscriptions 
            WHERE client_id = ? 
            ORDER BY end_date DESC, id DESC 
            LIMIT 1
          `).get(targetClientId);

          if (previousSub) {
            const prevStatus = (previousSub.end_date && previousSub.end_date < today) ? 'expired' : 'active';
            db.prepare(`
              UPDATE clients 
              SET start_date = ?, end_date = ?, status = ?, is_frozen = 0, remaining_debt = ? 
              WHERE id = ?
            `).run(previousSub.start_date, previousSub.end_date, prevStatus, newDebt, targetClientId);
          } else {
            // No remaining subscriptions -> Set to NO PLAN / INACTIVE
            db.prepare(`
              UPDATE clients 
              SET start_date = NULL, end_date = NULL, status = 'active', is_frozen = 0, remaining_debt = ? 
              WHERE id = ?
            `).run(newDebt, targetClientId);
          }
        }
      }

      return true;
    });

    runVoid();
    db.syncAllSubscriptionStatuses(db);
    return { success: true };
  } catch (err) {
    console.error('[subscriptions:delete] Error voiding subscription:', err.message);
    return { success: false, error: err.message };
  }
});
