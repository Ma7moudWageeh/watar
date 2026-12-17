import { useState, useEffect, useRef } from 'react';
import { CHANGELOG_DATA } from '../../data/changelog';
import { useUpdater } from '../../context/UpdaterContext';
import { useAdminMessages } from '../../context/AdminMessagesContext';

const CLEARED_KEY = 'watar_cleared_system_notices';
const VIEWED_KEY = 'watar_viewed_system_notices';

function readStoredIds(key, legacyKey) {
  try {
    return JSON.parse(localStorage.getItem(key) || (legacyKey ? localStorage.getItem(legacyKey) : null) || '[]');
  } catch {
    return [];
  }
}

export function useTopNavNotifications() {
  const [notificationOpen, setNotificationOpen] = useState(false);
  const notificationRef = useRef(null);

  const updater = useUpdater();
  const adminMessages = useAdminMessages();

  const latestRelease = CHANGELOG_DATA?.[0] || {
    version: '1.0.0',
    title: 'الإصدار الرسمي الأول لنظام WATAR لإدارة الجيمات والأندية الرياضية',
    releaseDate: 'ديسمبر 2026',
  };

  const [clearedNotices, setClearedNotices] = useState(() =>
    readStoredIds(CLEARED_KEY, 'gym_cleared_system_notices'),
  );
  const [viewedNotices, setViewedNotices] = useState(() =>
    readStoredIds(VIEWED_KEY, 'gym_viewed_system_notices'),
  );

  const releaseNoticeId = `release_v${latestRelease.version}`;
  const isUpdateVisible = updater.hasActiveUpdate;
  const isReleaseVisible = !clearedNotices.includes(releaseNoticeId);

  const visibleAdminMessages = adminMessages.messages || [];
  const readAdminMessageIds = adminMessages.readIds || [];
  const unreadAdminCount = adminMessages.unreadCount || 0;

  const totalVisibleItems =
    (isUpdateVisible ? 1 : 0) +
    visibleAdminMessages.length +
    (isReleaseVisible ? 1 : 0);

  const unviewedReleaseCount =
    isReleaseVisible && !viewedNotices.includes(releaseNoticeId) ? 1 : 0;

  const unreadCount =
    (isUpdateVisible ? 1 : 0) +
    unreadAdminCount +
    (notificationOpen ? 0 : unviewedReleaseCount);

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
    if (willOpen && isReleaseVisible) {
      setViewedNotices((prev) => {
        if (prev.includes(releaseNoticeId)) return prev;
        const next = [...prev, releaseNoticeId];
        try {
          localStorage.setItem(VIEWED_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    }
  };

  const handleClearAll = () => {
    if (isReleaseVisible) {
      const next = Array.from(new Set([...clearedNotices, releaseNoticeId]));
      setClearedNotices(next);
      try {
        localStorage.setItem(CLEARED_KEY, JSON.stringify(next));
      } catch {}
    }
    if (unreadAdminCount > 0) {
      void adminMessages.markAllRead();
    }
  };

  return {
    notificationRef,
    notificationOpen,
    setNotificationOpen,
    unreadCount,
    totalVisibleItems,
    isUpdateVisible,
    isReleaseVisible,
    updaterStatus: updater.status,
    updaterVersion: updater.version,
    updaterPercent: updater.percent,
    updaterError: updater.error,
    adminMessages: visibleAdminMessages,
    readAdminMessageIds,
    latestRelease,
    toggleNotificationDropdown,
    handleClearAll,
    handleDownloadUpdate: updater.downloadUpdate,
    handleInstallUpdate: updater.installUpdate,
    handleRetryUpdate: updater.retryDownload,
    handleMarkAdminMessageRead: adminMessages.markRead,
  };
}
