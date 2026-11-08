export const systemApi = {
  openExternal: (...args) => (window.electronAPI.system?.openExternal || window.electronAPI.openExternalUrl)(...args),
  openExternalUrl: (...args) => (window.electronAPI.openExternalUrl || window.electronAPI.system?.openExternal)(...args),
  getPathForFile: (...args) => window.electronAPI.getPathForFile(...args),
  settleDebt: (...args) => (window.electronAPI.settleDebt || window.electronAPI.clients?.settleDebt)(...args),
};
