'use strict';

const { LICENSE_API_TIMEOUT_MS, getSupabaseConfig } = require('./licenseConfig');

function isNetworkOrAbortError(err) {
  if (!err) return false;
  if (err.name === 'AbortError' || err.name === 'FetchError') return true;
  const code = String(err.code || err.cause?.code || '');
  if (['ENOTFOUND', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EAI_AGAIN', 'ENETUNREACH'].includes(code)) {
    return true;
  }
  const msg = String(err.message || '').toLowerCase();
  return msg.includes('fetch failed') || msg.includes('network') || msg.includes('enotfound') || msg.includes('aborted');
}

function createLicenseApiClient(options = {}) {
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
    ? options.timeoutMs
    : LICENSE_API_TIMEOUT_MS;
  const fetchImpl = typeof options.fetchImpl === 'function'
    ? options.fetchImpl
    : (...args) => globalThis.fetch(...args);

  async function postJson(functionPath, payload) {
    const { url, anonKey } = getSupabaseConfig({
      supabaseUrl: options.supabaseUrl,
      supabaseAnonKey: options.supabaseAnonKey,
    });

    if (!url) {
      return {
        ok: false,
        offline: true,
        status: 0,
        code: 'SUPABASE_NOT_CONFIGURED',
        error: 'Cloud license endpoint is not configured.',
      };
    }

    const endpoint = `${url}/functions/v1/${functionPath}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    if (typeof timer.unref === 'function') timer.unref();

    const headers = { 'Content-Type': 'application/json' };
    if (anonKey) {
      headers.apikey = anonKey;
      headers.Authorization = `Bearer ${anonKey}`;
    }

    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (response.ok && data && data.success) {
        return {
          ok: true,
          offline: false,
          status: response.status,
          code: 'OK',
          data,
        };
      }

      const code = (data && data.code) || `HTTP_${response.status}`;
      const error = (data && (data.error || data.message)) || `License server returned HTTP ${response.status}`;

      return {
        ok: false,
        offline: false,
        status: response.status,
        code,
        error,
        data,
      };
    } catch (err) {
      const isTimeout = err && err.name === 'AbortError';
      const offline = isNetworkOrAbortError(err);
      return {
        ok: false,
        offline,
        status: 0,
        code: isTimeout ? 'TIMEOUT' : (offline ? 'OFFLINE' : 'REQUEST_FAILED'),
        error: isTimeout ? 'Request timed out contacting license server.' : (err?.message || 'Network request failed.'),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  function activate({
    email,
    password,
    installationId,
    deviceLabel = '',
    confirmTransfer = false,
    telegramChatId,
    appVersion = '',
  }) {
    const body = {
      email,
      password,
      installation_id: installationId,
      device_label: deviceLabel,
      confirm_transfer: Boolean(confirmTransfer),
      app_version: appVersion,
    };
    if (typeof telegramChatId === 'string' && telegramChatId.trim()) {
      body.telegram_chat_id = telegramChatId.trim();
    }
    return postJson('license-activate', body);
  }

  function heartbeat({
    sessionId,
    installationId,
    appVersion = '',
    telegramChatId,
  }) {
    const body = {
      session_id: sessionId,
      installation_id: installationId,
      app_version: appVersion,
    };
    if (telegramChatId !== undefined) {
      body.telegram_chat_id = telegramChatId;
    }
    return postJson('license-heartbeat', body);
  }

  function reportStrike({
    sessionId,
    installationId,
    strikes,
    clientUtc,
    virtualUtc,
    maxSeenUtc,
    reason,
    appVersion = '',
  }) {
    return postJson('license-report-strike', {
      session_id: sessionId,
      installation_id: installationId,
      strike_count: strikes,
      detected_utc: clientUtc,
      virtual_utc: virtualUtc,
      max_seen_utc: maxSeenUtc || virtualUtc,
      reason: reason || 'clock_rollback',
      app_version: appVersion,
    });
  }

  return {
    activate,
    heartbeat,
    reportStrike,
  };
}

module.exports = {
  createLicenseApiClient,
};
