'use strict';

/**
 * Scheduler for automated daily backups and Telegram pending sync polling.
 */
function createBackupScheduler({
  autoBackupService,
  telegramQueueService,
  events
} = {}) {
  let initialTimer = null;
  let intervalTimer = null;
  let running = false;

  function runCycle() {
    if (!autoBackupService || typeof autoBackupService.runAutoDailyBackup !== 'function') {
      return Promise.resolve();
    }
    return autoBackupService.runAutoDailyBackup().then(() => {
      if (telegramQueueService && typeof telegramQueueService.syncPendingTelegramBackup === 'function') {
        return telegramQueueService.syncPendingTelegramBackup().catch(() => {});
      }
    }).catch((err) => {
      console.error('[BackupScheduler] Error in cycle:', err);
    });
  }

  function start(options = {}) {
    if (running) {
      stop();
    }
    running = true;

    const initialDelayMs = options.initialDelayMs !== undefined ? options.initialDelayMs : 5000;
    const intervalMs = options.intervalMs !== undefined ? options.intervalMs : 20 * 60 * 1000;

    initialTimer = setTimeout(() => {
      runCycle();
    }, initialDelayMs);

    intervalTimer = setInterval(() => {
      runCycle();
    }, intervalMs);
  }

  function stop() {
    if (initialTimer) {
      clearTimeout(initialTimer);
      initialTimer = null;
    }
    if (intervalTimer) {
      clearInterval(intervalTimer);
      intervalTimer = null;
    }
    running = false;
  }

  function triggerNow() {
    return runCycle();
  }

  function isRunning() {
    return running;
  }

  return {
    start,
    stop,
    triggerNow,
    isRunning
  };
}

module.exports = {
  createBackupScheduler
};
