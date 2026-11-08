'use strict';

const Database = require('better-sqlite3');

/**
 * Runs SQLite integrity check on a database file.
 * Returns true if integrity check passes with 'ok'.
 */
function verifyDatabaseIntegrity(filePath) {
  const tempDb = new Database(filePath);
  try {
    const check = tempDb.pragma('integrity_check');
    return Boolean(check && check[0] && check[0].integrity_check === 'ok');
  } finally {
    try {
      tempDb.close();
    } catch (e) {}
  }
}

module.exports = {
  verifyDatabaseIntegrity
};
