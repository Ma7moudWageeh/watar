const db = require('./db');
const { runInitPhase } = require('./core/db/startupPipeline');

function initSchema(dbInstance = db) {
  const target = dbInstance || db;
  runInitPhase(target);
}

const migration007 = require('./core/db/migrations/007-client-codes');

function generateNextClientCode(dbInstance = db) {
  return migration007.generateNextClientCode(dbInstance || db);
}

function sanitizeClientCodes(dbInstance = db) {
  return migration007.sanitizeClientCodes(dbInstance || db);
}

module.exports = { initSchema, generateNextClientCode, sanitizeClientCodes };
