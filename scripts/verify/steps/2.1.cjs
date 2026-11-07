'use strict';
const assert = require('assert');
const {
  canDeleteSubscription,
  canDeleteClient,
  canDeleteExpense,
  canManagePackages,
  canManageBackups,
  canManageUsers
} = require('../../../electron/domain/permissions');

// 1. canDeleteSubscription: (userRole || role || '').toLowerCase() === 'owner'
assert.strictEqual(canDeleteSubscription('owner'), true);
assert.strictEqual(canDeleteSubscription('reception'), false);
assert.strictEqual(canDeleteSubscription(undefined), false);
assert.strictEqual(canDeleteSubscription(''), false);
assert.strictEqual(canDeleteSubscription('OWNER'), true);

// 2. canDeleteClient: !(userRole && userRole !== 'owner') => !role || role === 'owner'
assert.strictEqual(canDeleteClient('owner'), true);
assert.strictEqual(canDeleteClient('reception'), false);
assert.strictEqual(canDeleteClient(undefined), true);
assert.strictEqual(canDeleteClient(''), true);
assert.strictEqual(canDeleteClient('OWNER'), false);

// 3. canDeleteExpense: userRole === 'owner'
assert.strictEqual(canDeleteExpense('owner'), true);
assert.strictEqual(canDeleteExpense('reception'), false);
assert.strictEqual(canDeleteExpense(undefined), false);
assert.strictEqual(canDeleteExpense(''), false);
assert.strictEqual(canDeleteExpense('OWNER'), false);

// 4. canManagePackages: !(userRole && userRole !== 'owner') => !role || role === 'owner'
assert.strictEqual(canManagePackages('owner'), true);
assert.strictEqual(canManagePackages('reception'), false);
assert.strictEqual(canManagePackages(undefined), true);
assert.strictEqual(canManagePackages(''), true);
assert.strictEqual(canManagePackages('OWNER'), false);

// 5. canManageBackups: !(userRole && userRole !== 'owner') => !role || role === 'owner'
assert.strictEqual(canManageBackups('owner'), true);
assert.strictEqual(canManageBackups('reception'), false);
assert.strictEqual(canManageBackups(undefined), true);
assert.strictEqual(canManageBackups(''), true);
assert.strictEqual(canManageBackups('OWNER'), false);

// 6. canManageUsers: requestingRole === 'owner'
assert.strictEqual(canManageUsers('owner'), true);
assert.strictEqual(canManageUsers('reception'), false);
assert.strictEqual(canManageUsers(undefined), false);
assert.strictEqual(canManageUsers(''), false);
assert.strictEqual(canManageUsers('OWNER'), false);

console.log('OK 2.1');
