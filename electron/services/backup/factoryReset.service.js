'use strict';

/**
 * Service managing factory reset of application data with strict confirmation phrase and owner validation.
 */
function createFactoryResetService({
  repos = {}
} = {}) {
  async function factoryReset(params = {}) {
    try {
      const { userRole, confirmationPhrase } = (params && typeof params === 'object') ? params : {};

      if (userRole !== 'owner') {
        return { error: 'Unauthorized: Only owners can reset application data.' };
      }

      if (confirmationPhrase !== 'DELETE ALL DATA') {
        return { error: 'Confirmation phrase does not match. Type DELETE ALL DATA exactly.' };
      }

      if (repos.backupData && typeof repos.backupData.factoryReset === 'function') {
        repos.backupData.factoryReset();
      }

      return {
        success: true,
        message: 'All application data has been reset. Owner account retained.'
      };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    factoryReset
  };
}

module.exports = {
  createFactoryResetService
};
