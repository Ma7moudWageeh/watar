'use strict';

function up(dbInstance) {
  const safeAddColumn = (table, columnDef) => {
    try {
      dbInstance.prepare(`ALTER TABLE ${table} ADD COLUMN ${columnDef}`).run();
    } catch (e) {
      // Column already exists or safely ignore
    }
  };

  // Subscriptions Table Migrations
  safeAddColumn('subscriptions', 'is_frozen INTEGER DEFAULT 0');
  safeAddColumn('subscriptions', 'freeze_date TEXT DEFAULT NULL');
  safeAddColumn('subscriptions', 'status TEXT DEFAULT "active"');
  safeAddColumn('subscriptions', 'price REAL DEFAULT 0');
  safeAddColumn('subscriptions', 'paid_amount REAL DEFAULT 0');
  safeAddColumn('subscriptions', 'remaining_amount REAL DEFAULT 0');
  safeAddColumn('subscriptions', 'plan_id INTEGER');
  safeAddColumn('subscriptions', 'duration_days INTEGER DEFAULT 30');
  safeAddColumn('subscriptions', 'is_deferred INTEGER DEFAULT 0');
  safeAddColumn('subscriptions', 'frozen_on TEXT DEFAULT NULL');
  safeAddColumn('subscriptions', 'frozen_days INTEGER DEFAULT 0');
  safeAddColumn('subscriptions', 'freeze_reason TEXT DEFAULT NULL');
  safeAddColumn('subscriptions', 'freeze_mode TEXT DEFAULT NULL');
  safeAddColumn('subscriptions', 'freeze_end_date TEXT DEFAULT NULL');

  // Clients Table Migrations
  safeAddColumn('clients', 'remaining_debt REAL DEFAULT 0');
  safeAddColumn('clients', 'status TEXT DEFAULT "active"');
  safeAddColumn('clients', 'is_frozen INTEGER DEFAULT 0');
  safeAddColumn('clients', 'birth_date TEXT');
  safeAddColumn('clients', 'created_at DATETIME');
  safeAddColumn('clients', 'is_pending_activation INTEGER DEFAULT 0');
  safeAddColumn('clients', 'start_date TEXT');
  safeAddColumn('clients', 'end_date TEXT');
  safeAddColumn('clients', 'freeze_reason TEXT DEFAULT NULL');

  // Transactions Table Migrations
  safeAddColumn('transactions', 'subscription_id INTEGER DEFAULT NULL');
}

module.exports = {
  id: '004-schema-integrity',
  up
};
