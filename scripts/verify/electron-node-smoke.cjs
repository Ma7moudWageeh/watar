'use strict';
const Database = require('better-sqlite3');
const db = new Database(':memory:');
const row = db.prepare('SELECT 1 AS one').get();
if (row.one !== 1) process.exit(1);
console.log('OK electron-node ' + process.versions.electron);
