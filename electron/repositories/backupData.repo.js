'use strict';

const { sanitizeClientCodes } = require('../core/db/migrations/007-client-codes');

/**
 * Repository covering all database operations for backup, export, import,
 * reset, and Telegram settings.
 */
function createBackupDataRepository(db) {
  return {
    getTelegramConfigMap() {
      const rows = db.prepare(`
        SELECT key, value FROM settings WHERE key IN (
          'telegram_chat_id', 'telegram_backup_enabled', 'telegram_last_sent_date',
          'telegram_verified', 'telegram_pending_sync', 'last_telegram_backup_time',
          'last_local_backup_timestamp'
        )
      `).all();
      const configMap = {};
      for (const r of rows) configMap[r.key] = r.value;
      return configMap;
    },

    getTelegramSettings() {
      const rows = db.prepare(`
        SELECT key, value FROM settings WHERE key IN (
          'telegram_chat_id', 'telegram_backup_enabled', 'telegram_last_sent_date',
          'telegram_verified', 'telegram_pending_sync'
        )
      `).all();
      const configMap = {};
      for (const r of rows) configMap[r.key] = r.value;
      return configMap;
    },

    getSetting(key) {
      const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
      return row ? row.value : null;
    },

    getAllSettings() {
      const rows = db.prepare('SELECT key, value FROM settings').all();
      const allSettings = {};
      for (const s of rows) {
        allSettings[s.key] = s.value;
      }
      return allSettings;
    },

    setSetting(key, value) {
      return db.prepare(`
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `).run(key, String(value));
    },

    saveTelegramConfig({ chatId, enabled }) {
      const stmtUpsertSetting = db.prepare(`
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `);
      const tx = db.transaction(() => {
        if (chatId !== undefined) {
          stmtUpsertSetting.run('telegram_chat_id', String(chatId).trim());
        }
        if (enabled !== undefined) {
          stmtUpsertSetting.run('telegram_backup_enabled', enabled ? '1' : '0');
        }
      });
      tx();
      return true;
    },

    setTelegramVerified(verified, chatId) {
      const stmtUpsertSetting = db.prepare(`
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `);
      const tx = db.transaction(() => {
        stmtUpsertSetting.run('telegram_verified', verified ? '1' : '0');
        if (chatId !== undefined && chatId !== null) {
          stmtUpsertSetting.run('telegram_chat_id', String(chatId).trim());
        }
      });
      tx();
      return true;
    },

    disconnectTelegram() {
      const stmtUpsertSetting = db.prepare(`
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `);
      const tx = db.transaction(() => {
        stmtUpsertSetting.run('telegram_chat_id', '');
        stmtUpsertSetting.run('telegram_verified', '0');
        stmtUpsertSetting.run('telegram_backup_enabled', '0');
        stmtUpsertSetting.run('telegram_pending_sync', '0');
      });
      tx();
      return true;
    },

    updateTelegramSentTimestamps(nowIso, nowMs) {
      const stmtUpsertSetting = db.prepare(`
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `);
      const tx = db.transaction(() => {
        stmtUpsertSetting.run('telegram_last_sent_date', nowIso);
        stmtUpsertSetting.run('last_telegram_backup_time', String(nowMs));
      });
      tx();
      return true;
    },

    setPendingSync(flag) {
      return db.prepare(`
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `).run('telegram_pending_sync', flag ? '1' : '0');
    },

    setLastLocalBackupTimestamp(timestamp) {
      return db.prepare(`
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `).run('last_local_backup_timestamp', String(timestamp));
    },

    countClients() {
      try {
        const row = db.prepare('SELECT COUNT(*) as c FROM clients').get();
        return row ? row.c : 0;
      } catch (e) {
        return 0;
      }
    },

    getClientsForCsvExport() {
      return db.prepare(`
        SELECT 
          c.client_code,
          c.name,
          c.phone,
          c.emergency_contact,
          c.national_id,
          c.gender,
          c.date_of_birth,
          c.weight_kg,
          c.registered_at,
          (SELECT s.status FROM subscriptions s WHERE s.client_id = c.id ORDER BY s.id DESC LIMIT 1) as status,
          (SELECT p.title FROM subscriptions s JOIN packages p ON s.package_id = p.id WHERE s.client_id = c.id ORDER BY s.id DESC LIMIT 1) as active_package,
          (SELECT s.end_date FROM subscriptions s WHERE s.client_id = c.id ORDER BY s.id DESC LIMIT 1) as expiry_date
        FROM clients c
        ORDER BY c.id ASC
      `).all();
    },

    getPaymentsForCsvExport() {
      return db.prepare(`
        SELECT 
          'INCOME' as record_type,
          p.paid_at as date,
          c.name as party_name,
          c.client_code as ref_code,
          COALESCE(pkg.title, p.type) as category_or_package,
          p.note as description,
          p.amount
        FROM payments p
        LEFT JOIN clients c ON p.client_id = c.id
        LEFT JOIN subscriptions s ON p.subscription_id = s.id
        LEFT JOIN packages pkg ON s.package_id = pkg.id
      `).all();
    },

    getExpensesForCsvExport() {
      return db.prepare(`
        SELECT 
          'EXPENSE' as record_type,
          expense_date as date,
          'Vendor / Operational' as party_name,
          '-' as ref_code,
          COALESCE(category, 'Miscellaneous') as category_or_package,
          title || COALESCE(' - ' || description, '') as description,
          -amount as amount
        FROM expenses
      `).all();
    },

    exportAllData() {
      return {
        packages: db.prepare('SELECT * FROM packages').all(),
        clients: db.prepare('SELECT * FROM clients').all(),
        subscriptions: db.prepare('SELECT * FROM subscriptions').all(),
        payments: db.prepare('SELECT * FROM payments').all(),
        expenses: db.prepare('SELECT * FROM expenses').all(),
        body_progress: db.prepare('SELECT * FROM body_progress').all(),
        users: db.prepare('SELECT id, full_name, username, role, created_at FROM users').all()
      };
    },

    importAllData(data) {
      const counts = {
        packages: 0,
        clients: 0,
        subscriptions: 0,
        payments: 0,
        expenses: 0,
        body_progress: 0
      };

      const stmtImportPackage = db.prepare(`
        INSERT INTO packages (id, title, description, duration_days, default_price, is_active, created_at)
        VALUES (@id, @title, @description, @duration_days, @default_price, @is_active, @created_at)
        ON CONFLICT(id) DO UPDATE SET
          title=excluded.title, description=excluded.description,
          duration_days=excluded.duration_days, default_price=excluded.default_price,
          is_active=excluded.is_active
      `);

      const stmtImportClient = db.prepare(`
        INSERT INTO clients (
          id, name, phone, date_of_birth, height_cm, weight_kg, area, other_sports,
          injuries, has_conditions, medical_details, client_code, emergency_contact,
          national_id, gender, notes, profile_photo, registered_at
        ) VALUES (
          @id, @name, @phone, @date_of_birth, @height_cm, @weight_kg, @area, @other_sports,
          @injuries, @has_conditions, @medical_details, @client_code, @emergency_contact,
          @national_id, @gender, @notes, @profile_photo, @registered_at
        )
        ON CONFLICT(id) DO UPDATE SET
          name=excluded.name, phone=excluded.phone, date_of_birth=excluded.date_of_birth,
          height_cm=excluded.height_cm, weight_kg=excluded.weight_kg, area=excluded.area,
          other_sports=excluded.other_sports, injuries=excluded.injuries,
          has_conditions=excluded.has_conditions, medical_details=excluded.medical_details,
          client_code=excluded.client_code, emergency_contact=excluded.emergency_contact,
          national_id=excluded.national_id, gender=excluded.gender, notes=excluded.notes,
          profile_photo=excluded.profile_photo
      `);

      const stmtImportSubscription = db.prepare(`
        INSERT INTO subscriptions (
          id, client_id, package_id, start_date, end_date, price, status,
          frozen_on, frozen_days, freeze_reason, freeze_mode, freeze_end_date, created_at
        ) VALUES (
          @id, @client_id, @package_id, @start_date, @end_date, @price, @status,
          @frozen_on, @frozen_days, @freeze_reason, @freeze_mode, @freeze_end_date, @created_at
        )
        ON CONFLICT(id) DO UPDATE SET
          client_id=excluded.client_id, package_id=excluded.package_id,
          start_date=excluded.start_date, end_date=excluded.end_date, price=excluded.price,
          status=excluded.status, frozen_on=excluded.frozen_on, frozen_days=excluded.frozen_days,
          freeze_reason=excluded.freeze_reason, freeze_mode=excluded.freeze_mode,
          freeze_end_date=excluded.freeze_end_date
      `);

      const stmtImportPayment = db.prepare(`
        INSERT INTO payments (id, client_id, subscription_id, amount, type, note, paid_at)
        VALUES (@id, @client_id, @subscription_id, @amount, @type, @note, @paid_at)
        ON CONFLICT(id) DO UPDATE SET
          client_id=excluded.client_id, subscription_id=excluded.subscription_id,
          amount=excluded.amount, type=excluded.type, note=excluded.note, paid_at=excluded.paid_at
      `);

      const stmtImportExpense = db.prepare(`
        INSERT INTO expenses (id, title, amount, category, description, expense_date, created_at)
        VALUES (@id, @title, @amount, @category, @description, @expense_date, @created_at)
        ON CONFLICT(id) DO UPDATE SET
          title=excluded.title, amount=excluded.amount, category=excluded.category,
          description=excluded.description, expense_date=excluded.expense_date
      `);

      const stmtImportBodyProgress = db.prepare(`
        INSERT INTO body_progress (id, client_id, weight_kg, notes, logged_at)
        VALUES (@id, @client_id, @weight_kg, @notes, @logged_at)
        ON CONFLICT(id) DO UPDATE SET
          client_id=excluded.client_id, weight_kg=excluded.weight_kg,
          notes=excluded.notes, logged_at=excluded.logged_at
      `);

      const importTxn = db.transaction(() => {
        for (const pkg of data.packages || []) {
          stmtImportPackage.run({
            id: pkg.id,
            title: pkg.title,
            description: pkg.description || null,
            duration_days: pkg.duration_days,
            default_price: pkg.default_price,
            is_active: pkg.is_active ?? 1,
            created_at: pkg.created_at || new Date().toISOString()
          });
          counts.packages += 1;
        }

        for (const c of data.clients || []) {
          stmtImportClient.run({
            id: c.id,
            name: c.name,
            phone: c.phone,
            date_of_birth: c.date_of_birth || null,
            height_cm: c.height_cm || null,
            weight_kg: c.weight_kg || 0,
            area: c.area || null,
            other_sports: c.other_sports || null,
            injuries: c.injuries || null,
            has_conditions: c.has_conditions ? 1 : 0,
            medical_details: c.medical_details || null,
            client_code: c.client_code || null,
            emergency_contact: c.emergency_contact || null,
            national_id: c.national_id || null,
            gender: c.gender || null,
            notes: c.notes || null,
            profile_photo: c.profile_photo || null,
            registered_at: c.registered_at || new Date().toISOString()
          });
          counts.clients += 1;
        }

        for (const s of data.subscriptions || []) {
          stmtImportSubscription.run({
            id: s.id,
            client_id: s.client_id,
            package_id: s.package_id || null,
            start_date: s.start_date,
            end_date: s.end_date,
            price: s.price,
            status: s.status || 'active',
            frozen_on: s.frozen_on || null,
            frozen_days: s.frozen_days || 0,
            freeze_reason: s.freeze_reason || null,
            freeze_mode: s.freeze_mode || null,
            freeze_end_date: s.freeze_end_date || null,
            created_at: s.created_at || new Date().toISOString()
          });
          counts.subscriptions += 1;
        }

        for (const p of data.payments || []) {
          stmtImportPayment.run({
            id: p.id,
            client_id: p.client_id,
            subscription_id: p.subscription_id || null,
            amount: p.amount,
            type: p.type || 'subscription',
            note: p.note || null,
            paid_at: p.paid_at || new Date().toISOString()
          });
          counts.payments += 1;
        }

        for (const e of data.expenses || []) {
          stmtImportExpense.run({
            id: e.id,
            title: e.title,
            amount: e.amount,
            category: e.category || null,
            description: e.description || null,
            expense_date: e.expense_date,
            created_at: e.created_at || new Date().toISOString()
          });
          counts.expenses += 1;
        }

        for (const b of data.body_progress || []) {
          stmtImportBodyProgress.run({
            id: b.id,
            client_id: b.client_id,
            weight_kg: b.weight_kg || null,
            notes: b.notes || null,
            logged_at: b.logged_at || new Date().toISOString()
          });
          counts.body_progress += 1;
        }
      });

      importTxn();
      sanitizeClientCodes(db);
      return { counts };
    },

    factoryReset() {
      const resetTxn = db.transaction(() => {
        db.prepare('DELETE FROM payments').run();
        db.prepare('DELETE FROM body_progress').run();
        db.prepare('DELETE FROM subscriptions').run();
        db.prepare('DELETE FROM expenses').run();
        db.prepare('DELETE FROM alerts').run();
        db.prepare('DELETE FROM clients').run();
        db.prepare("DELETE FROM users WHERE role != 'owner'").run();
        db.prepare('DELETE FROM packages').run();
        const insertPkg = db.prepare('INSERT INTO packages (title, duration_days, default_price) VALUES (?, ?, ?)');
        insertPkg.run('1 Month', 30, 200);
        insertPkg.run('3 Months', 90, 500);
        insertPkg.run('Annual', 365, 1500);
      });
      resetTxn();
      return true;
    }
  };
}

module.exports = {
  createBackupDataRepository
};
