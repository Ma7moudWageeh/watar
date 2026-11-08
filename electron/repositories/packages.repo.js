'use strict';

function createPackagesRepository(db) {
  return {
    getAll() {
      return db.prepare('SELECT * FROM packages ORDER BY is_active DESC, default_price ASC').all();
    },

    getById(id) {
      return db.prepare('SELECT * FROM packages WHERE id = ?').get(id);
    },

    create(title, durationDays, defaultPrice, description) {
      return db.prepare(`
      INSERT INTO packages (title, duration_days, default_price, description, is_active)
      VALUES (?, ?, ?, ?, 1)
    `).run(title, durationDays, defaultPrice, description);
    },

    update(title, durationDays, defaultPrice, description, id) {
      return db.prepare(`
      UPDATE packages 
      SET title = ?, duration_days = ?, default_price = ?, description = ?
      WHERE id = ?
    `).run(title, durationDays, defaultPrice, description, id);
    },

    getIsActive(id) {
      return db.prepare('SELECT is_active FROM packages WHERE id = ?').get(id);
    },

    updateIsActive(isActive, id) {
      return db.prepare('UPDATE packages SET is_active = ? WHERE id = ?').run(isActive, id);
    },

    countSubscriptions(packageId) {
      return db.prepare(`
      SELECT COUNT(*) AS count 
      FROM subscriptions 
      WHERE package_id = ?
    `).get(packageId);
    },

    delete(id) {
      return db.prepare('DELETE FROM packages WHERE id = ?').run(id);
    }
  };
}

module.exports = { createPackagesRepository };
