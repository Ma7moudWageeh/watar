'use strict';

function createUsersRepository(db) {
  return {
    countOwners() {
      return db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'owner'").get();
    },

    insertOwner(fullName, username, password, masterPin, securityPin) {
      return db.prepare(`
        INSERT INTO users (full_name, username, password, role, master_pin, security_pin)
        VALUES (?, ?, ?, 'owner', ?, ?)
      `).run(fullName, username, password, masterPin, securityPin);
    },

    findByUsername(username) {
      return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    },

    getFirstOwner() {
      return db.prepare("SELECT * FROM users WHERE role = 'owner' LIMIT 1").get();
    },

    findCredentialsByUsername(username) {
      return db.prepare('SELECT id, username, security_pin, master_pin FROM users WHERE username = ?').get(username);
    },

    updatePassword(password, username) {
      return db.prepare('UPDATE users SET password = ? WHERE username = ?').run(password, username);
    },

    listAll() {
      return db.prepare('SELECT id, full_name, username, role, created_at FROM users ORDER BY role DESC, id ASC').all();
    },

    findIdByUsername(username) {
      return db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    },

    insertStaff(fullName, username, password) {
      return db.prepare(
        "INSERT INTO users (full_name, username, password, role) VALUES (?, ?, ?, 'reception')"
      ).run(fullName, username, password);
    },

    insertUser(fullName, username, password) {
      return db.prepare(
        "INSERT INTO users (full_name, username, password, role) VALUES (?, ?, ?, 'reception')"
      ).run(fullName, username, password);
    },

    findById(id) {
      return db.prepare('SELECT id, role FROM users WHERE id = ?').get(id);
    },

    deleteById(id) {
      return db.prepare('DELETE FROM users WHERE id = ?').run(id);
    },

    getPinHash(user) {
      return user ? (user.security_pin || user.master_pin || null) : null;
    }
  };
}

module.exports = { createUsersRepository };
