'use strict';
module.exports = {
  seed(db, ctl) {
    const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); const p = (v) => String(v).padStart(2, '0'); return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate()); };
    db.exec(`
      CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, full_name TEXT NOT NULL, username TEXT NOT NULL UNIQUE, password TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('owner','admin','reception','coach')), master_pin TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
      CREATE TABLE packages (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT, duration_days INTEGER NOT NULL,
        default_price REAL NOT NULL, is_active INTEGER NOT NULL DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
      CREATE TABLE clients (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL, weight_kg REAL NOT NULL,
        status TEXT DEFAULT 'active', registered_at DATETIME DEFAULT CURRENT_TIMESTAMP);
      CREATE TABLE subscriptions (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
        package_id INTEGER, start_date TEXT NOT NULL, end_date TEXT NOT NULL, duration_days INTEGER DEFAULT 30, price REAL DEFAULT 0,
        paid_amount REAL DEFAULT 0, remaining_amount REAL DEFAULT 0, is_deferred INTEGER DEFAULT 0, status TEXT NOT NULL DEFAULT 'active',
        frozen_on TEXT, frozen_days INTEGER DEFAULT 0, freeze_reason TEXT, freeze_mode TEXT, freeze_end_date TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
    `);
    const u = db.prepare('INSERT INTO users (full_name, username, password, role) VALUES (?,?,?,?)');
    u.run('Legacy Admin', 'boss', 'x', 'admin');      // id 1 must become owner
    u.run('Coach One', 'coach1', 'x', 'coach');       // id 2 must become reception
    u.run('Second Owner', 'owner2', 'x', 'owner');    // id 3 must become reception
    const c = db.prepare('INSERT INTO clients (name, phone, weight_kg, status) VALUES (?,?,?,?)');
    c.run('Client One', '01000000001', 70, 'OVERDUE');
    c.run('Client Two', '01000000002', 80, 'active');
    c.run('Client Three', '01000000003', 65, 'active');
    c.run('Client Four', '01000000004', 90, 'active');
    const s = db.prepare('INSERT INTO subscriptions (client_id, start_date, end_date, status, frozen_on, frozen_days, freeze_mode, freeze_end_date) VALUES (?,?,?,?,?,?,?,?)');
    s.run(1, d(-60), d(-30), 'OVERDUE', null, 0, null, null);            // legacy status -> expired
    s.run(2, d(-40), d(-10), 'active', null, 0, null, null);             // active but past end_date -> expired
    s.run(3, d(-20), d(20), 'frozen', d(-5), 0, 'timed', d(-1));         // timed freeze already finished -> auto unfreeze, end_date shifted
    s.run(4, d(-10), d(30), 'frozen', d(-3), 0, 'indefinite', null);     // indefinite freeze -> stays frozen
  },
  async run(h) {
    h.schema('after-legacy-boot');
    await h.dump('after-legacy-boot');
    await h.call('users after boot', 'auth:getUsers');
    await h.call('packages seeded after boot', 'packages:getAll');
    await h.call('clients after boot', 'clients:getAll');
  },
};
