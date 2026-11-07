const { openDatabase } = require('./core/db/connection');

let db;
try {
  db = openDatabase();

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
