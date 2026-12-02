'use strict';

function registerAllIpc() {
  require('../ipc/auth.ipc');
  require('../ipc/packages.ipc');
  require('../ipc/clients.ipc');
  require('../ipc/subscriptions.ipc');
  require('../ipc/payments.ipc');
  require('../ipc/bodyProgress.ipc');
  require('../ipc/expenses.ipc');
  require('../ipc/alerts.ipc');
  require('../ipc/reports.ipc');
  require('../ipc/backup.ipc');
  require('../ipc/print.ipc');
  require('../ipc/updater.ipc');
  require('../ipc/shell.ipc');
  require('../ipc/settings.ipc');
  require('../ipc/license.ipc');
}

module.exports = { registerAllIpc };
