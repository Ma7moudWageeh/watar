export const authApi = {
  checkOwnerExists: (...args) => window.electronAPI.auth.checkOwnerExists(...args),
  setupOwner: (...args) => window.electronAPI.auth.setupOwner(...args),
  login: (...args) => window.electronAPI.auth.login(...args),
  verifyPin: (...args) => window.electronAPI.auth.verifyPin(...args),
  verifyCredentialsPin: (...args) => window.electronAPI.auth.verifyCredentialsPin(...args),
  resetPassword: (...args) => window.electronAPI.auth.resetPassword(...args),
  getUsers: (...args) => window.electronAPI.auth.getUsers(...args),
  createAdmin: (...args) => window.electronAPI.auth.createAdmin(...args),
  deleteUser: (...args) => window.electronAPI.auth.deleteUser(...args),
};
