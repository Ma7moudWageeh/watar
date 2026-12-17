'use strict';

const fs = require('fs');
const path = require('path');

const MAX_STORED_MESSAGES = 50;
const MAX_TRACKED_IDS = 200;

function normalizeMessage(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const body = typeof raw.body === 'string' ? raw.body.trim() : '';
  if (!id || !body) return null;

  const rawRole = String(raw.audience_role || 'owner_only').trim().toLowerCase();
  const audience_role = rawRole === 'all_staff' ? 'all_staff' : 'owner_only';

  return {
    id,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : null,
    body,
    audience_role,
    is_urgent: Boolean(raw.is_urgent),
    created_at: typeof raw.created_at === 'string' && raw.created_at.trim()
      ? raw.created_at.trim()
      : new Date().toISOString(),
  };
}

function normalizeState(raw) {
  const base = { messages: [], readIds: [], dismissedBannerIds: [] };
  if (!raw || typeof raw !== 'object') return base;

  const seen = new Set();
  const messages = [];
  if (Array.isArray(raw.messages)) {
    for (const item of raw.messages) {
      const m = normalizeMessage(item);
      if (m && !seen.has(m.id)) {
        seen.add(m.id);
        messages.push(m);
      }
    }
  }
  messages.sort((a, b) => Date.parse(b.created_at || 0) - Date.parse(a.created_at || 0));

  const readIds = Array.isArray(raw.readIds)
    ? Array.from(new Set(raw.readIds.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()))).slice(-MAX_TRACKED_IDS)
    : [];

  const dismissedBannerIds = Array.isArray(raw.dismissedBannerIds)
    ? Array.from(new Set(raw.dismissedBannerIds.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()))).slice(-MAX_TRACKED_IDS)
    : [];

  return {
    messages: messages.slice(0, MAX_STORED_MESSAGES),
    readIds,
    dismissedBannerIds,
  };
}

function filterMessagesForRole(messages, role) {
  const isOwner = String(role || '').trim().toLowerCase() === 'owner';
  return (Array.isArray(messages) ? messages : []).filter((m) => {
    if (!m) return false;
    if (m.audience_role === 'owner_only') return isOwner;
    return true;
  });
}

function createAdminMessagesStore(options = {}) {
  const { storagePath, getUserDataDir } = options;
  let memoryState = null;

  function resolveFilePath() {
    if (typeof storagePath === 'string' && storagePath.trim()) {
      return storagePath.trim();
    }
    if (typeof getUserDataDir === 'function') {
      try {
        const dir = getUserDataDir();
        if (typeof dir === 'string' && dir.trim()) {
          return path.join(dir.trim(), 'admin-messages.json');
        }
      } catch {
        return null;
      }
    }
    return null;
  }

  function load() {
    const filePath = resolveFilePath();
    if (!filePath) {
      if (!memoryState) memoryState = normalizeState(null);
      return memoryState;
    }

    try {
      if (fs.existsSync(filePath)) {
        const rawText = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(rawText);
        memoryState = normalizeState(parsed);
        return memoryState;
      }
    } catch {
      // Recover gracefully from corrupted JSON file
    }

    if (!memoryState) memoryState = normalizeState(null);
    return memoryState;
  }

  function save(nextState) {
    const normalized = normalizeState(nextState);
    memoryState = normalized;
    const filePath = resolveFilePath();
    if (filePath) {
      try {
        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(filePath, JSON.stringify(normalized, null, 2), 'utf8');
      } catch {
        // Keep in-memory state if disk write fails
      }
    }
    return normalized;
  }

  function syncFromHeartbeat(rawMessages) {
    if (!Array.isArray(rawMessages)) {
      return { changed: false, state: load() };
    }
    const prev = load();
    const prevSig = JSON.stringify(prev.messages);
    const next = save({
      messages: rawMessages,
      readIds: prev.readIds,
      dismissedBannerIds: prev.dismissedBannerIds,
    });
    const nextSig = JSON.stringify(next.messages);
    return { changed: prevSig !== nextSig, state: next };
  }

  function markRead(messageId) {
    const cleanId = typeof messageId === 'string' ? messageId.trim() : '';
    const current = load();
    if (!cleanId || current.readIds.includes(cleanId)) {
      return current;
    }
    return save({
      ...current,
      readIds: [...current.readIds, cleanId],
    });
  }

  function dismissBanner(messageId) {
    const cleanId = typeof messageId === 'string' ? messageId.trim() : '';
    const current = load();
    if (!cleanId || current.dismissedBannerIds.includes(cleanId)) {
      return current;
    }
    return save({
      ...current,
      dismissedBannerIds: [...current.dismissedBannerIds, cleanId],
    });
  }

  function getForRole(role) {
    const state = load();
    const visible = filterMessagesForRole(state.messages, role);
    const visibleIds = new Set(visible.map((m) => m.id));
    return {
      messages: visible,
      readIds: state.readIds.filter((id) => visibleIds.has(id)),
      dismissedBannerIds: state.dismissedBannerIds.filter((id) => visibleIds.has(id)),
    };
  }

  return {
    load,
    save,
    syncFromHeartbeat,
    markRead,
    dismissBanner,
    getForRole,
  };
}

module.exports = {
  createAdminMessagesStore,
  filterMessagesForRole,
  normalizeMessage,
  normalizeState,
};
