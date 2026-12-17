import { useState, useEffect, useRef } from 'react';
import { updaterApi } from '../../services/api/updaterApi';
import { CHANGELOG_DATA } from '../../data/changelog';

export function useTopNavNotifications() {
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [updateProgress, setUpdateProgress] = useState(null);
  const [updateDownloaded, setUpdateDownloaded] = useState(false);
  const notificationRef = useRef(null);

  useEffect(() => {
    updaterApi.onUpdateAvailable?.((info) => {
      setUpdateInfo(info);
    });
    updaterApi.onDownloadProgress?.((progress) => {
      setUpdateProgress(progress.percent);
    });
    updaterApi.onUpdateDownloaded?.(() => {
      setUpdateDownloaded(true);
    });
    updaterApi.check?.();
  }, []);

  const latestRelease = CHANGELOG_DATA?.[0] || {
    version: '1.0.0',
    title: 'الثيم الرمادي الداكن العصري، توحيد الصلاحيات وحماية البيانات المالية',
    releaseDate: 'نوفمبر 2026',
  };

  const [clearedNotices, setClearedNotices] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('watar_cleared_system_notices') ||
        localStorage.getItem('gym_cleared_system_notices') ||
        '[]'
      );
    } catch {
      return [];
    }
  });

  const [viewedNotices, setViewedNotices] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('watar_viewed_system_notices') ||
        localStorage.getItem('gym_viewed_system_notices') ||
        '[]'
      );
    } catch {
      return [];
    }
  });

  const isUpdateVisible = updateInfo && !clearedNotices.includes('system_update');
  const releaseNoticeId = `release_v${latestRelease.version}`;
  const isReleaseVisible = !clearedNotices.includes(releaseNoticeId);

  const activeNotices = [];
  if (isUpdateVisible) {
    activeNotices.push({
      id: 'system_update',
      type: 'update',
      title: updateDownloaded ? 'Update Ready to Install' : `Update Available (v${updateInfo?.version || 'New'})`,
      desc: updateDownloaded ? 'Update downloaded. Restart the app to apply.' : 'A new official version of WATAR is ready.',
      isDownloaded: updateDownloaded,
      progress: updateProgress,
    });
  }
  if (isReleaseVisible) {
    activeNotices.push({
      id: releaseNoticeId,
      type: 'release',
      version: latestRelease.version,
      title: `Official Release v${latestRelease.version}`,
      desc: `${latestRelease.title} (${latestRelease.releaseDate})`,
      categories: latestRelease.categories || [],
    });
  }

  const unreadCount = notificationOpen
    ? 0
    : activeNotices.filter((n) => !viewedNotices.includes(n.id)).length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setNotificationOpen(false);
      }
    };
    if (notificationOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notificationOpen]);

  const toggleNotificationDropdown = () => {
    const willOpen = !notificationOpen;
    setNotificationOpen(willOpen);
    if (willOpen) {
      const currentIds = activeNotices.map((n) => n.id);
      setViewedNotices((prev) => {
        const next = Array.from(new Set([...prev, ...currentIds]));
        try {
          localStorage.setItem('watar_viewed_system_notices', JSON.stringify(next));
        } catch {}
        return next;
      });
    }
  };

  const handleClearAll = () => {
    const allIds = activeNotices.map((n) => n.id);
    const next = Array.from(new Set([...clearedNotices, ...allIds]));
    setClearedNotices(next);
    try {
      localStorage.setItem('watar_cleared_system_notices', JSON.stringify(next));
    } catch {}
  };

  const handleDownloadUpdate = () => {
    updaterApi.download?.();
  };

  const handleInstallUpdate = () => {
    updaterApi.quitAndInstall?.();
  };

  return {
    notificationRef,
    notificationOpen,
    setNotificationOpen,
    unreadCount,
    activeNotices,
    isUpdateVisible,
    isReleaseVisible,
    updateDownloaded,
    updateInfo,
    updateProgress,
    latestRelease,
    toggleNotificationDropdown,
    handleClearAll,
    handleDownloadUpdate,
    handleInstallUpdate,
  };
}
