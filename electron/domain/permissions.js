'use strict';
const { ROLES } = require('./roles');

function canDeleteSubscription(role) {
  return (role || '').toLowerCase() === ROLES.OWNER;
}

function canDeleteClient(role) {
  return !role || role === ROLES.OWNER;
}

function canDeleteExpense(role) {
  return role === ROLES.OWNER;
}

function canManagePackages(role) {
  return !role || role === ROLES.OWNER;
}

function canManageBackups(role) {
  return !role || role === ROLES.OWNER;
}

function canManageUsers(role) {
  return role === ROLES.OWNER;
}

module.exports = {
  canDeleteSubscription,
  canDeleteClient,
  canDeleteExpense,
  canManagePackages,
  canManageBackups,
  canManageUsers
};
