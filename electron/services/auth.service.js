'use strict';
const bcrypt = require('bcryptjs');
const { canManageUsers } = require('../domain/permissions');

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

  async function login({ username, password } = {}) {
    try {
      const user = repos.users.findByUsername(username);
      if (!user) {
        return { error: 'Invalid username or password.' };
      }

      const isValid = bcrypt.compareSync(password, user.password);
      if (!isValid) {
        return { error: 'Invalid username or password.' };
      }

      const rawRole = (user.role || '').toLowerCase();
      const isPrimaryOwner = Number(user.id) === 1;
      const normalizedRole = (isPrimaryOwner && (rawRole === 'owner' || rawRole === 'admin')) ? 'owner' : 'reception';

      return {
        success: true,
        user: {
          id: user.id,
          fullName: user.full_name,
          username: user.username,
          role: normalizedRole
        }
      };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function verifyPin({ pin } = {}) {
    try {
      const owner = repos.users.getFirstOwner();
      if (!owner) {
        return { error: 'Owner not found.' };
      }

      const pinHash = getUserPinHash(owner);
      if (!pinHash) {
        return { error: 'Security PIN not configured.' };
      }

      const isValid = bcrypt.compareSync(pin, pinHash);
      if (!isValid) {
        return { error: 'Invalid PIN.' };
      }

      return { success: true };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function verifyCredentialsPin({ username, pin } = {}) {
    try {
      if (!username || !pin) {
        return { error: 'Username and Security PIN are required.' };
      }

      const user = repos.users.findCredentialsByUsername(username);
      if (!user) {
        return { error: 'Invalid username or Security PIN.' };
      }

      const pinHash = getUserPinHash(user);
      if (!pinHash) {
        return { error: 'Security PIN not configured for this account.' };
      }

      const isValid = bcrypt.compareSync(pin, pinHash);
      if (!isValid) {
        return { error: 'Invalid username or Security PIN.' };
      }

      return { success: true, userId: user.id, username: user.username };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function resetPassword({ username, newPassword, pin } = {}) {
    try {
      const user = repos.users.findByUsername(username);
      if (!user) {
        return { error: 'User not found.' };
      }

      const pinHash = getUserPinHash(user);
      if (!pinHash) {
        return { error: 'Security PIN not configured for this account.' };
      }

      const isValidPin = bcrypt.compareSync(pin, pinHash);
      if (!isValidPin) {
        return { error: 'Invalid PIN.' };
      }

      const passwordHash = bcrypt.hashSync(newPassword, SALT_ROUNDS);
      repos.users.updatePassword(passwordHash, username);

      const rawRole = (user.role || '').toLowerCase();
      const isPrimaryOwner = Number(user.id) === 1;
      const normalizedRole = (isPrimaryOwner && (rawRole === 'owner' || rawRole === 'admin')) ? 'owner' : 'reception';

      return {
        success: true,
        user: {
          id: user.id,
          fullName: user.full_name,
          username: user.username,
          role: normalizedRole
        }
      };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function getUsers() {
    try {
      const users = repos.users.listAll().map(u => ({
        ...u,
        role: ((u.role || '').toLowerCase() === 'owner' && Number(u.id) === 1) ? 'owner' : 'reception'
      }));
      return { success: true, users };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function createAdmin({ fullName, username, password, requestingRole } = {}) {
    try {
      if (!canManageUsers(requestingRole)) {
        return { error: 'Unauthorized: Only owners can create staff accounts.' };
      }

      const existing = repos.users.findIdByUsername(username);
      if (existing) {
        return { error: `Username "${username}" is already taken.` };
      }

      const passwordHash = bcrypt.hashSync(password, SALT_ROUNDS);
      const info = repos.users.insertStaff(fullName, username, passwordHash);

      return { success: true, id: info.lastInsertRowid };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function deleteUser({ id, requestingRole } = {}) {
    try {
      if (!canManageUsers(requestingRole)) {
        return { error: 'Unauthorized.' };
      }
      const user = repos.users.findById(id);
      if (!user) return { error: 'User not found.' };
      if (Number(id) === 1 || (user.role === 'owner' && Number(user.id) === 1)) {
        return { error: 'Cannot delete the owner account.' };
      }
      repos.users.deleteById(id);
      return { success: true };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    checkOwnerExists,
    setupOwner,
    login,
    verifyPin,
    verifyCredentialsPin,
    resetPassword,
    getUsers,
    createAdmin,
    deleteUser
  };
}

module.exports = { createAuthService, getUserPinHash, SALT_ROUNDS };
