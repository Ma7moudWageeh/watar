const Database = require('better-sqlite3');
const { app } = require('electron');
const path = require('path');
const fs = require('fs');

const userDataPath = (app && typeof app.getPath === 'function') ? app.getPath('userData') : process.cwd();
if (!fs.existsSync(userDataPath)) {
  fs.mkdirSync(userDataPath, { recursive: true });
}

const dbPath = path.join(userDataPath, 'gym-pro.db');
let db;
try {
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  const { runOpenPhase } = require('./core/db/startupPipeline');
  runOpenPhase(db);

} catch (err) {
  console.error('Failed to initialize database:', err);
}

module.exports = db;

const subscriptionSync = require('./services/subscriptionSync.service');

function addDays(dateStr, days) {
  return subscriptionSync.addDays(dateStr, days);
}

function daysBetween(fromDateStr, toDateStr) {
  return subscriptionSync.daysBetween(fromDateStr, toDateStr);
}

function unfreezeSubscriptionRecord(target, sub, today) {
  return subscriptionSync.unfreezeSubscriptionRecord(target, sub, today);
}

// Central auto-expiration + timed freeze sync
function syncAllSubscriptionStatuses(dbInstance) {
  return subscriptionSync.syncAllSubscriptionStatuses(dbInstance || db);
}

function ensureSchemaIntegrity(dbInstance) {
  require('./core/db/migrations/004-schema-integrity').up(dbInstance);
}

module.exports.ensureSchemaIntegrity = ensureSchemaIntegrity;
module.exports.syncAllSubscriptionStatuses = syncAllSubscriptionStatuses;
module.exports.unfreezeSubscriptionRecord = unfreezeSubscriptionRecord;
module.exports.addDays = addDays;
module.exports.daysBetween = daysBetween;
