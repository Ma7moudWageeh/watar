'use strict';
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

function getUserPinHash(user) {
  return (user && (user.security_pin || user.master_pin)) || null;
}

function createAuthService(deps) {
  const { repos } = deps;

  async function checkOwnerExists() {
    try {
      const row = repos.users.countOwners();
      return { exists: row.count > 0 };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function setupOwner({ fullName, username, password, masterPin } = {}) {
    try {
      const row = repos.users.countOwners();
      if (row.count > 0) {
        return { error: 'Owner already exists.' };
      }

      const passwordHash = bcrypt.hashSync(password, SALT_ROUNDS);
      const pinHash = bcrypt.hashSync(masterPin, SALT_ROUNDS);

      repos.users.insertOwner(fullName, username, passwordHash, pinHash, pinHash);
      return { success: true };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    checkOwnerExists,
    setupOwner
  };
}

module.exports = { createAuthService, getUserPinHash, SALT_ROUNDS };
