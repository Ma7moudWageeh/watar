'use strict';

const { getContainer } = require('../container');

/**
 * Stage 2 startup gate: initializes local Vault + monotonic clock before
 * BrowserWindow creation and always allows window launch so React AppGate can
 * render activation, lock, and backup-recovery screens safely.
 */
async function evaluateLicenseStartupGate() {
  try {
    const container = getContainer();
    if (!container?.services?.license || typeof container.services.license.initialize !== 'function') {
      return { ok: true };
    }
    const status = await container.services.license.initialize({
      runStartupHeartbeat: false,
      startSchedulers: true,
    });
    return { ok: true, status };
  } catch (err) {
    console.error('[LicenseGate] Startup initialization failed:', err?.message || err);
    return { ok: true, error: err?.message || String(err) };
  }
}

module.exports = { evaluateLicenseStartupGate };
