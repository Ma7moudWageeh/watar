'use strict';
// Composition root. Lazy so that requiring it never opens the DB at load time.
let instance = null;

function createLicenseStack({ db, repos, electronMod }) {
  const isPackaged = Boolean(electronMod?.app?.isPackaged);
  // Strictly forbid any test override when running a packaged production build
  if (!isPackaged && electronMod && electronMod.__testLicenseService) {
    return electronMod.__testLicenseService;
  }

  const { createVaultStorage } = require('../licensing/vaultStorage');
  const tokenVerifier = require('../licensing/tokenVerifier');
  const { createMonotonicClock } = require('../licensing/monotonicClock');
  const licenseEvaluator = require('../licensing/licenseEvaluator');
  const { createLicenseApiClient } = require('../licensing/licenseApiClient');
  const { createLicenseService } = require('../licensing/licenseService');
  const { createAdminMessagesStore } = require('../licensing/adminMessagesStore');

  const vaultStorage = createVaultStorage();
  const monotonicClock = createMonotonicClock({ vaultStorage });
  const apiClient = createLicenseApiClient();
  const adminMessagesStore = createAdminMessagesStore({
    getUserDataDir: () => {
      try {
        return electronMod?.app?.getPath?.('userData') || null;
      } catch {
        return null;
      }
    },
  });

  return createLicenseService({
    vaultStorage,
    tokenVerifier,
    monotonicClock,
    licenseEvaluator,
    apiClient,
    adminMessagesStore,
    db,
    repos,
    getAppVersion: () => {
      try {
        return electronMod?.app?.getVersion?.() || '1.0.0';
      } catch {
        return '1.0.0';
      }
    },
  });
}

function broadcastLicenseStatus(electronMod, status) {
  try {
    const BrowserWindow = electronMod?.BrowserWindow;
    if (!BrowserWindow || typeof BrowserWindow.getAllWindows !== 'function') return;
    // Strip ownerBanner on generic push; role-gated IPC / getOwnerBanner controls visibility
    const safePayload = status ? { ...status, ownerBanner: null } : null;
    for (const win of BrowserWindow.getAllWindows()) {
      if (win && !win.isDestroyed?.() && win.webContents && typeof win.webContents.send === 'function') {
        win.webContents.send('license:status-changed', safePayload);
      }
    }
  } catch {
    // Ignore broadcast errors during window close
  }
}

function broadcastAdminMessagesUpdated(electronMod, payload) {
  try {
    const BrowserWindow = electronMod?.BrowserWindow;
    if (!BrowserWindow || typeof BrowserWindow.getAllWindows !== 'function') return;
    for (const win of BrowserWindow.getAllWindows()) {
      if (win && !win.isDestroyed?.() && win.webContents && typeof win.webContents.send === 'function') {
        win.webContents.send('license:messages-updated', payload || { updatedAt: Date.now() });
      }
    }
  } catch {
    // Ignore broadcast errors during window close
  }
}

function buildContainer() {
  const db = require('../db'); // F2 records the exact export shape; adapt ONLY this line to it
  const clock = require('../core/clock');
  const events = require('../core/events');
  const { EVENTS } = events;
  const repos = {};
  const services = {};
  let electronMod = null;
  try { electronMod = require('electron'); } catch (e) {}
  const dialog = electronMod?.dialog || null;

  const { createBodyProgressRepository } = require('../repositories/bodyProgress.repo'); repos.bodyProgress = createBodyProgressRepository(db);
  const { createBodyProgressService } = require('../services/bodyProgress.service'); services.bodyProgress = createBodyProgressService({ db, repos, clock, events });
  const { createAppSettingsRepository } = require('../repositories/appSettings.repo'); repos.appSettings = createAppSettingsRepository(db);
  const { createSettingsService } = require('../services/settings.service'); services.settings = createSettingsService({ db, repos, clock, events });
  const { createPaymentsRepository } = require('../repositories/payments.repo'); repos.payments = createPaymentsRepository(db);
  const { createPaymentsService } = require('../services/payments.service'); services.payments = createPaymentsService({ db, repos, clock, events });
  const { createExpensesRepository } = require('../repositories/expenses.repo'); repos.expenses = createExpensesRepository(db);
  const { createExpensesService } = require('../services/expenses.service'); services.expenses = createExpensesService({ db, repos, clock, events });
  const { createPackagesRepository } = require('../repositories/packages.repo'); repos.packages = createPackagesRepository(db);
  const { createPackagesService } = require('../services/packages.service'); services.packages = createPackagesService({ db, repos, clock, events });
  const { createUsersRepository } = require('../repositories/users.repo'); repos.users = createUsersRepository(db);
  const { createAuthService } = require('../services/auth.service'); services.auth = createAuthService({ db, repos, clock, events });
  const { createAlertsRepository } = require('../repositories/alerts.repo'); repos.alerts = createAlertsRepository(db);
  const { createAlertsService } = require('../services/alerts.service'); services.alerts = createAlertsService({ db, repos, clock, events });
  const { createReportsRepository } = require('../repositories/reports.repo'); repos.reports = createReportsRepository(db);
  const { createReportsService } = require('../services/reports.service'); services.reports = createReportsService({ db, repos, clock, events });
  const { createClientsRepository } = require('../repositories/clients.repo'); repos.clients = createClientsRepository(db);
  const { createClientsService } = require('../services/clients.service'); services.clients = createClientsService({ db, repos, clock, events, dialog });
  const { createSubscriptionsRepository } = require('../repositories/subscriptions.repo'); repos.subscriptions = createSubscriptionsRepository(db);
  const { createCheckinsRepository } = require('../repositories/checkins.repo'); repos.checkins = createCheckinsRepository(db);
  const { createSubscriptionsService } = require('../services/subscriptions.service'); services.subscriptions = createSubscriptionsService({ db, repos, clock, events });
  const { createElectronPlatform } = require('../core/platform/electronPlatform'); const platform = createElectronPlatform();
  const { createReceiptBrandingService } = require('../services/receiptBranding.service'); services.receiptBranding = createReceiptBrandingService({ db, repos, platform });
  const { createReceiptRepository } = require('../repositories/receipt.repo'); repos.receipt = createReceiptRepository(db);
  const { createReceiptService } = require('../services/receipt.service'); services.receipt = createReceiptService({ db, repos, clock, events, receiptBrandingService: services.receiptBranding });
  const { createBackupDataRepository } = require('../repositories/backupData.repo'); repos.backupData = createBackupDataRepository(db);
  const { createOwnerSecurityOtpService } = require('../services/auth/ownerSecurityOtp.service'); services.ownerSecurityOtp = createOwnerSecurityOtpService({ repos });
  const { createOwnerPasswordSecurityService } = require('../services/auth/ownerPasswordSecurity.service'); services.ownerPasswordSecurity = createOwnerPasswordSecurityService({ repos, otpService: services.ownerSecurityOtp });
  const { createBackupPaths } = require('../services/backup/backupPaths'); services.backupPaths = createBackupPaths({ platform });
  const { createZipBackupService } = require('../services/backup/zipBackup.service'); services.zipBackup = createZipBackupService({ db, repos, platform });
  const { createTelegramConfigService } = require('../services/backup/telegramConfig.service'); services.telegramConfig = createTelegramConfigService({ db, repos, platform, zipBackupService: services.zipBackup, ownerSecurityOtpService: services.ownerSecurityOtp, events });
  const { createTelegramQueueService } = require('../services/backup/telegramQueue.service'); services.telegramQueue = createTelegramQueueService({ repos, platform, events });
  const { createAutoBackupService } = require('../services/backup/autoBackup.service'); services.autoBackup = createAutoBackupService({ db, repos, platform, zipBackupService: services.zipBackup, events });
  const { createBackupScheduler } = require('../services/backup/backupScheduler'); services.backupScheduler = createBackupScheduler({ autoBackupService: services.autoBackup, telegramQueueService: services.telegramQueue, events });
  const { createExportCsvService } = require('../services/backup/exportCsv.service'); services.exportCsv = createExportCsvService({ repos, platform });
  const { createJsonDataService } = require('../services/backup/jsonData.service'); services.jsonData = createJsonDataService({ repos, platform });
  const { createFactoryResetService } = require('../services/backup/factoryReset.service'); services.factoryReset = createFactoryResetService({ repos });

  services.license = createLicenseStack({ db, repos, electronMod });

  if (services.license && typeof services.license.onStatusChange === 'function') {
    services.license.onStatusChange((status) => broadcastLicenseStatus(electronMod, status));
  }
  if (services.license && typeof services.license.onMessagesUpdated === 'function') {
    services.license.onMessagesUpdated((payload) => broadcastAdminMessagesUpdated(electronMod, payload));
  }

  events.on(EVENTS.APP_LAUNCHED, () => {
    Promise.resolve(services.license?.heartbeat?.({ reason: 'app_launched' })).catch(() => {});
  });
  events.on(EVENTS.BACKUP_DISPATCHED, () => {
    Promise.resolve(services.license?.heartbeat?.({ forceTelegramSync: true, reason: 'backup_dispatched' })).catch(() => {});
  });
  events.on(EVENTS.TELEGRAM_LINK_CHANGED, (payload = {}) => {
    Promise.resolve(services.license?.syncTelegramChatId?.(payload.chatId ?? null)).catch(() => {});
  });

  return { db, clock, events, repos, services, platform };
}

function getContainer() {
  if (!instance) instance = buildContainer();
  return instance;
}

module.exports = { getContainer };
