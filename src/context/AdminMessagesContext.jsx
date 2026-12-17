import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { AuthContext } from './AuthContext';
import { licenseApi } from '../services/api/licenseApi';

export const AdminMessagesContext = createContext(null);

const FALLBACK_MESSAGES = {
  messages: [],
  readIds: [],
  dismissedBannerIds: [],
  unreadCount: 0,
  urgentBannerMessage: null,
  markRead: async () => {},
  markAllRead: async () => {},
  dismissBanner: async () => {},
  refresh: async () => {},
};

export function filterAdminMessagesByRole(messages, role) {
  const isOwner = String(role || '').trim().toLowerCase() === 'owner';
  return (Array.isArray(messages) ? messages : []).filter((msg) => {
    if (!msg || !msg.id) return false;
    if (msg.audience_role === 'owner_only') return isOwner;
    return true;
  });
}

export function AdminMessagesProvider({ children }) {
  const auth = useContext(AuthContext);
  const role = auth?.user?.role?.toLowerCase() || '';

  const [messages, setMessages] = useState([]);
  const [readIds, setReadIds] = useState([]);
  const [dismissedBannerIds, setDismissedBannerIds] = useState([]);

  const loadMessages = useCallback(async () => {
    if (!role) {
      setMessages([]);
      setReadIds([]);
      setDismissedBannerIds([]);
      return;
    }
    try {
      if (!licenseApi || typeof licenseApi.getAdminMessages !== 'function') {
        return;
      }
      const res = await licenseApi.getAdminMessages(role);
      const visible = filterAdminMessagesByRole(res?.messages || [], role);
      setMessages(visible);
      setReadIds(Array.isArray(res?.readIds) ? res.readIds : []);
      setDismissedBannerIds(Array.isArray(res?.dismissedBannerIds) ? res.dismissedBannerIds : []);
    } catch {
      // Keep existing state safely on transient errors
    }
  }, [role]);

  useEffect(() => {
    let active = true;
    loadMessages();

    const unsub =
      typeof licenseApi?.onMessagesUpdated === 'function'
        ? licenseApi.onMessagesUpdated(() => {
            if (active) loadMessages();
          })
        : null;

    return () => {
      active = false;
      if (typeof unsub === 'function') unsub();
    };
  }, [loadMessages]);

  const markRead = useCallback(async (id) => {
    if (!id) return;
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    try {
      await licenseApi.markAdminMessageRead?.(id);
    } catch {
      // Ignore IPC error
    }
  }, []);

  const markAllRead = useCallback(async () => {
    const unread = messages.filter((m) => !readIds.includes(m.id));
    if (unread.length === 0) return;
    setReadIds((prev) => Array.from(new Set([...prev, ...unread.map((m) => m.id)])));
    await Promise.all(
      unread.map((m) => Promise.resolve(licenseApi.markAdminMessageRead?.(m.id)).catch(() => {})),
    );
  }, [messages, readIds]);

  const dismissBanner = useCallback(async (id) => {
    if (!id) return;
    setDismissedBannerIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    try {
      await licenseApi.dismissAdminBanner?.(id);
    } catch {
      // Ignore IPC error
    }
  }, []);

  const unreadCount = useMemo(
    () => messages.filter((m) => !readIds.includes(m.id)).length,
    [messages, readIds],
  );

  const urgentBannerMessage = useMemo(
    () => messages.find((m) => m.is_urgent && !dismissedBannerIds.includes(m.id)) || null,
    [messages, dismissedBannerIds],
  );

  const value = useMemo(
    () => ({
      messages,
      readIds,
      dismissedBannerIds,
      unreadCount,
      urgentBannerMessage,
      markRead,
      markAllRead,
      dismissBanner,
      refresh: loadMessages,
    }),
    [messages, readIds, dismissedBannerIds, unreadCount, urgentBannerMessage, markRead, markAllRead, dismissBanner, loadMessages],
  );

  return <AdminMessagesContext.Provider value={value}>{children}</AdminMessagesContext.Provider>;
}

export function useAdminMessages() {
  return useContext(AdminMessagesContext) || FALLBACK_MESSAGES;
}
