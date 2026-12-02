'use strict';

const crypto = require('crypto');
const { execFile } = require('child_process');
const { REGISTRY_KEY_PATH, REGISTRY_VALUE_NAME } = require('./licenseConfig');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function createDefaultClockState() {
  return {
    max_seen_utc: null,
    virtual_now_utc: null,
    rollback_strikes: 0,
    last_server_sync_utc: null,
    clock_tampered: false,
    os_clock_offset_ms: 0,
    pending_strike_report: null,
  };
}

function createEmptyVault(installationId) {
  return {
    installation_id: installationId || crypto.randomUUID(),
    lease_token: null,
    signature: null,
    clock_state: createDefaultClockState(),
  };
}

function normalizeClockState(raw) {
  const base = createDefaultClockState();
  if (!raw || typeof raw !== 'object') return base;
  return {
    max_seen_utc: typeof raw.max_seen_utc === 'string' ? raw.max_seen_utc : null,
    virtual_now_utc: typeof raw.virtual_now_utc === 'string' ? raw.virtual_now_utc : null,
    rollback_strikes: Number.isInteger(raw.rollback_strikes) && raw.rollback_strikes >= 0 ? raw.rollback_strikes : 0,
    last_server_sync_utc: typeof raw.last_server_sync_utc === 'string' ? raw.last_server_sync_utc : null,
    clock_tampered: Boolean(raw.clock_tampered),
    os_clock_offset_ms: Number.isFinite(raw.os_clock_offset_ms) ? raw.os_clock_offset_ms : 0,
    pending_strike_report: raw.pending_strike_report && typeof raw.pending_strike_report === 'object'
      ? raw.pending_strike_report
      : null,
  };
}

function normalizeVaultShape(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  if (typeof parsed.installation_id !== 'string' || !UUID_RE.test(parsed.installation_id.trim())) {
    return null;
  }
  const token = typeof parsed.lease_token === 'string' && parsed.lease_token.trim()
    ? parsed.lease_token.trim()
    : null;
  let signature = typeof parsed.signature === 'string' && parsed.signature.trim()
    ? parsed.signature.trim()
    : null;
  if (!signature && token && token.includes('.')) {
    const parts = token.split('.');
    if (parts.length === 2 && parts[1]) signature = parts[1];
  }
  return {
    installation_id: parsed.installation_id.trim(),
    lease_token: token,
    signature,
    clock_state: normalizeClockState(parsed.clock_state),
  };
}

function execReg(args) {
  return new Promise((resolve, reject) => {
    execFile('reg.exe', args, { windowsHide: true, encoding: 'utf8' }, (err, stdout, stderr) => {
      if (err) {
        const msg = String(stderr || err.message || '');
        const exitCode = typeof err.code === 'number' ? err.code : 1;
        reject(Object.assign(new Error(msg || 'reg.exe failed'), { code: exitCode, stdout, stderr }));
        return;
      }
      resolve({ stdout: stdout || '', stderr: stderr || '' });
    });
  });
}

function createWindowsRegistryAdapter() {
  return {
    async readValue(keyPath, valueName) {
      try {
        const { stdout } = await execReg(['query', keyPath, '/v', valueName]);
        const escaped = valueName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`^\\s*${escaped}\\s+REG_SZ\\s+(.+?)\\s*$`, 'im');
        const m = stdout.match(re);
        return m ? m[1].trim() : null;
      } catch (err) {
        if (err && err.code === 1) return null;
        throw err;
      }
    },

    async writeValue(keyPath, valueName, data) {
      await execReg(['add', keyPath, '/v', valueName, '/t', 'REG_SZ', '/d', String(data), '/f']);
    },

    async clearValue(keyPath, valueName) {
      try {
        await execReg(['delete', keyPath, '/v', valueName, '/f']);
      } catch (err) {
        if (err && err.code === 1) return;
        throw err;
      }
    },
  };
}

function createElectronSafeStorageAdapter() {
  return {
    isEncryptionAvailable() {
      const electron = require('electron');
      return Boolean(electron?.safeStorage?.isEncryptionAvailable?.());
    },
    encryptString(plainText) {
      const electron = require('electron');
      if (!electron?.safeStorage) {
        throw new Error('Electron safeStorage is not available');
      }
      return electron.safeStorage.encryptString(plainText);
    },
    decryptString(buffer) {
      const electron = require('electron');
      if (!electron?.safeStorage) {
        throw new Error('Electron safeStorage is not available');
      }
      return electron.safeStorage.decryptString(buffer);
    },
  };
}

function createVaultStorage(options = {}) {
  const keyPath = options.keyPath || REGISTRY_KEY_PATH;
  const valueName = options.valueName || REGISTRY_VALUE_NAME;
  const registry = options.registryAdapter || createWindowsRegistryAdapter();
  const safeStorage = options.safeStorageAdapter || createElectronSafeStorageAdapter();

  let mutex = Promise.resolve();
  function enqueue(task) {
    const next = mutex.then(task, task);
    mutex = next.catch(() => {});
    return next;
  }

  function encryptVault(vaultObj) {
    if (safeStorage.isEncryptionAvailable && !safeStorage.isEncryptionAvailable()) {
      throw new Error('DPAPI safeStorage encryption is currently unavailable');
    }
    const serialized = JSON.stringify(vaultObj);
    const cipherBuf = safeStorage.encryptString(serialized);
    return Buffer.from(cipherBuf).toString('base64');
  }

  function decryptVaultBlob(base64Blob) {
    if (safeStorage.isEncryptionAvailable && !safeStorage.isEncryptionAvailable()) {
      throw new Error('DPAPI safeStorage decryption is currently unavailable');
    }
    const cipherBuf = Buffer.from(String(base64Blob), 'base64');
    if (cipherBuf.length === 0) {
      throw new Error('Empty encrypted vault blob');
    }
    const plainJson = safeStorage.decryptString(cipherBuf);
    const parsed = JSON.parse(plainJson);
    const normalized = normalizeVaultShape(parsed);
    if (!normalized) {
      throw new Error('Vault JSON failed structural validation');
    }
    return normalized;
  }

  async function readOrInitInternal({ persistIfNew = false } = {}) {
    const rawBlob = await registry.readValue(keyPath, valueName);
    if (!rawBlob) {
      const fresh = createEmptyVault();
      if (persistIfNew) {
        await registry.writeValue(keyPath, valueName, encryptVault(fresh));
      }
      return { vault: fresh, exists: false, initialized: persistIfNew, recoveredFromCorruption: false };
    }

    try {
      const vault = decryptVaultBlob(rawBlob);
      return { vault, exists: true, initialized: false, recoveredFromCorruption: false };
    } catch {
      const fresh = createEmptyVault();
      if (persistIfNew) {
        await registry.writeValue(keyPath, valueName, encryptVault(fresh));
      }
      return { vault: fresh, exists: true, initialized: persistIfNew, recoveredFromCorruption: true };
    }
  }

  function initVault() {
    return enqueue(() => readOrInitInternal({ persistIfNew: true }));
  }

  function readVault() {
    return enqueue(() => readOrInitInternal({ persistIfNew: false }));
  }

  function writeVault(vaultObj) {
    return enqueue(async () => {
      const normalized = normalizeVaultShape(vaultObj);
      if (!normalized) {
        throw new Error('Cannot write invalid vault structure');
      }
      const b64 = encryptVault(normalized);
      await registry.writeValue(keyPath, valueName, b64);
      return normalized;
    });
  }

  function updateVault(updaterFn) {
    return enqueue(async () => {
      const current = await readOrInitInternal({ persistIfNew: true });
      const updated = await updaterFn(current.vault, current);
      const normalized = normalizeVaultShape(updated);
      if (!normalized) {
        throw new Error('Vault updater returned invalid structure');
      }
      const b64 = encryptVault(normalized);
      await registry.writeValue(keyPath, valueName, b64);
      return normalized;
    });
  }

  async function getInstallationId() {
    const res = await initVault();
    return res.vault.installation_id;
  }

  function saveLease({ leaseToken, signature, clockState }) {
    return updateVault((vault) => {
      const sig = signature || (leaseToken && leaseToken.includes('.') ? leaseToken.split('.')[1] : null);
      return {
        ...vault,
        lease_token: leaseToken || null,
        signature: sig || null,
        clock_state: clockState ? normalizeClockState(clockState) : vault.clock_state,
      };
    });
  }

  function saveClockState(clockState) {
    return updateVault((vault) => ({
      ...vault,
      clock_state: normalizeClockState(clockState),
    }));
  }

  function clearLease() {
    return updateVault((vault) => ({
      ...vault,
      lease_token: null,
      signature: null,
    }));
  }

  function clearVault() {
    return enqueue(async () => {
      await registry.clearValue(keyPath, valueName);
      return true;
    });
  }

  return {
    initVault,
    readVault,
    writeVault,
    updateVault,
    getInstallationId,
    saveLease,
    saveClockState,
    clearLease,
    clearVault,
  };
}

module.exports = {
  createVaultStorage,
  createDefaultClockState,
  createEmptyVault,
  normalizeClockState,
  normalizeVaultShape,
  createWindowsRegistryAdapter,
  createElectronSafeStorageAdapter,
};
