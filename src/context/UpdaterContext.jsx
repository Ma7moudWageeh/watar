import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { updaterApi } from '../services/api/updaterApi';

export const UpdaterContext = createContext(null);

const FALLBACK_UPDATER = {
  status: 'idle',
  version: null,
  releaseNotes: null,
  percent: 0,
  error: null,
  toastDismissed: false,
  hasActiveUpdate: false,
  dismissToast: () => {},
  downloadUpdate: () => {},
  installUpdate: () => {},
  retryDownload: () => {},
  checkForUpdates: () => {},
};

export function UpdaterProvider({ children }) {
  const [status, setStatus] = useState('idle');
  const [version, setVersion] = useState(null);
  const [releaseNotes, setReleaseNotes] = useState(null);
  const [percent, setPercent] = useState(0);
  const [error, setError] = useState(null);
  const [toastDismissed, setToastDismissed] = useState(false);

  useEffect(() => {
    const unsubAvailable = updaterApi.onUpdateAvailable?.((data) => {
      const nextVersion = data?.version || null;
      setVersion(nextVersion);
      setReleaseNotes(data?.releaseNotes || null);
      setError(null);
      setPercent(0);
      setStatus('available');
      setToastDismissed(false);
    });

    const unsubProgress = updaterApi.onDownloadProgress?.((data) => {
      setStatus('downloading');
      setPercent(typeof data?.percent === 'number' ? data.percent : 0);
      setError(null);
    });

    const unsubDownloaded = updaterApi.onUpdateDownloaded?.((data) => {
      if (data?.version) setVersion(data.version);
      setPercent(100);
      setError(null);
      setStatus('downloaded');
    });

    const unsubError = updaterApi.onError?.((err) => {
      const msg = typeof err === 'string' ? err : (err?.message || 'Update download failed.');
      setError(msg);
      setStatus((prev) => (prev === 'idle' ? 'idle' : 'error'));
    });

    updaterApi.check?.();

    return () => {
      if (typeof unsubAvailable === 'function') unsubAvailable();
      if (typeof unsubProgress === 'function') unsubProgress();
      if (typeof unsubDownloaded === 'function') unsubDownloaded();
      if (typeof unsubError === 'function') unsubError();
    };
  }, []);

  const dismissToast = useCallback(() => {
    setToastDismissed(true);
  }, []);

  const downloadUpdate = useCallback(() => {
    setError(null);
    setPercent(0);
    setStatus('downloading');
    const result = updaterApi.download?.();
    if (result && typeof result.then === 'function') {
      result.then((res) => {
        if (res && res.error) {
          setError(String(res.error));
          setStatus('error');
        }
      }).catch((err) => {
        setError(err?.message || 'Download failed.');
        setStatus('error');
      });
    }
  }, []);

  const installUpdate = useCallback(() => {
    updaterApi.quitAndInstall?.();
  }, []);

  const retryDownload = useCallback(() => {
    downloadUpdate();
  }, [downloadUpdate]);

  const checkForUpdates = useCallback(() => {
    updaterApi.check?.();
  }, []);

  const hasActiveUpdate =
    status === 'available' ||
    status === 'downloading' ||
    status === 'downloaded' ||
    status === 'error';

  const value = useMemo(
    () => ({
      status,
      version,
      releaseNotes,
      percent,
      error,
      toastDismissed,
      hasActiveUpdate,
      dismissToast,
      downloadUpdate,
      installUpdate,
      retryDownload,
      checkForUpdates,
    }),
    [
      status,
      version,
      releaseNotes,
      percent,
      error,
      toastDismissed,
      hasActiveUpdate,
      dismissToast,
      downloadUpdate,
      installUpdate,
      retryDownload,
      checkForUpdates,
    ],
  );

  return <UpdaterContext.Provider value={value}>{children}</UpdaterContext.Provider>;
}

export function useUpdater() {
  return useContext(UpdaterContext) || FALLBACK_UPDATER;
}
