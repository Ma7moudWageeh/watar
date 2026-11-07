'use strict';

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { getDbPath } = require('../paths');

function openDatabase(customPath) {
  const dbPath = customPath || getDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  return db;
}

module.exports = { openDatabase };
