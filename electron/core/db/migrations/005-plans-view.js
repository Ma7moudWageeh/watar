'use strict';

function up(db) {
  try {
    db.prepare(`
      CREATE VIEW IF NOT EXISTS plans AS 
      SELECT id, title as name, title, default_price as price, default_price, duration_days, is_active, created_at 
      FROM packages
    `).run();
  } catch (e) {}
}

module.exports = {
  id: '005-plans-view',
  up
};
