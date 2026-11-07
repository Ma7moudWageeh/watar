'use strict';

function up(db) {
  try {
    db.prepare("UPDATE users SET role = 'owner' WHERE id = (SELECT id FROM users ORDER BY id ASC LIMIT 1)").run();
    db.prepare("UPDATE users SET role = 'reception' WHERE id != (SELECT id FROM users ORDER BY id ASC LIMIT 1)").run();
  } catch (e) {
    console.error('User role standardization error:', e);
  }
}

module.exports = {
  id: '003-single-owner',
  up
};
