'use strict';
const { canManagePackages } = require('../domain/permissions');

function createPackagesService(deps) {
  const { repos } = deps;

  async function getAll() {
    try {
      const packages = repos.packages.getAll();
      return { success: true, packages };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function getById({ id } = {}) {
    try {
      const packageItem = repos.packages.getById(id);
      if (!packageItem) return { error: 'Package not found' };
      return { success: true, package: packageItem };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function create({ title, duration_days, default_price, description, userRole } = {}) {
    try {
      if (!canManagePackages(userRole)) {
        return { error: 'Unauthorized: Only owners can create membership packages.' };
      }

      const info = repos.packages.create(title, duration_days, default_price, description);
      return { success: true, id: info.lastInsertRowid };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function update({ id, title, duration_days, default_price, description, userRole } = {}) {
    try {
      if (!canManagePackages(userRole)) {
        return { error: 'Unauthorized: Only owners can update membership packages.' };
      }

      repos.packages.update(title, duration_days, default_price, description, id);
      return { success: true };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function toggleActive({ id, userRole } = {}) {
    try {
      if (!canManagePackages(userRole)) {
        return { error: 'Unauthorized: Only owners can modify package status.' };
      }

      const pkg = repos.packages.getIsActive(id);
      if (!pkg) return { error: 'Package not found' };

      const newStatus = pkg.is_active === 1 ? 0 : 1;
      repos.packages.updateIsActive(newStatus, id);
      return { success: true, is_active: newStatus };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function deletePackage(packageId) {
    try {
      const targetId = typeof packageId === 'object' && packageId !== null ? (packageId.id || packageId.packageId) : packageId;
      const userRole = typeof packageId === 'object' && packageId !== null ? packageId.userRole : undefined;

      if (!canManagePackages(userRole)) {
        return {
          success: false,
          error: 'UNAUTHORIZED',
          message: 'Unauthorized: Only owners can delete membership packages.'
        };
      }

      // 1. Safety Check: Verify if any client subscriptions reference this package
      const activeCheck = repos.packages.countSubscriptions(targetId);

      if (activeCheck && activeCheck.count > 0) {
        return {
          success: false,
          error: 'CANNOT_DELETE_ACTIVE_RECORDS',
          message: 'Cannot permanently delete this package because it is linked to existing client subscriptions. Please deactivate it instead.'
        };
      }

      // 2. Perform deletion if no subscriptions are attached
      const result = repos.packages.delete(targetId);

      return { success: result.changes > 0 };
    } catch (error) {
      console.error('Error deleting package:', error);
      return { success: false, error: error.message };
    }
  }

  return {
    getAll,
    getById,
    create,
    update,
    toggleActive,
    delete: deletePackage
  };
}

module.exports = { createPackagesService };
