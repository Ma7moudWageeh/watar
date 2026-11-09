export const updaterApi = {
  check: (...args) => window.electronAPI?.updater?.check?.(...args),
  download: (...args) => window.electronAPI?.updater?.download?.(...args),
  quitAndInstall: (...args) => window.electronAPI?.updater?.quitAndInstall?.(...args),
  onUpdateAvailable: (...args) => window.electronAPI?.updater?.onUpdateAvailable?.(...args),
  onDownloadProgress: (...args) => window.electronAPI?.updater?.onDownloadProgress?.(...args),
  onUpdateProgress: (...args) => window.electronAPI?.updater?.onUpdateProgress?.(...args),
  onUpdateDownloaded: (...args) => window.electronAPI?.updater?.onUpdateDownloaded?.(...args),
  onError: (...args) => window.electronAPI?.updater?.onError?.(...args),
};
