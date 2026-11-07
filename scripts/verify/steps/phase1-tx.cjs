'use strict';
const path = require('path');
const assert = require('assert');
const Database = require('better-sqlite3');
const { withTransaction, onBeforeCommit } = require('../../../electron/core/db/transaction');

const db = new Database(':memory:');
db.exec('CREATE TABLE t (v TEXT);');

let hookCount = 0;
onBeforeCommit((passedDb) => {
  assert.strictEqual(passedDb, db);
  hookCount += 1;
});

// Test committing transaction
const res1 = withTransaction(db, () => {
  db.prepare('INSERT INTO t (v) VALUES (?)').run('committed');
  return 42;
});
assert.strictEqual(res1, 42);
assert.strictEqual(hookCount, 1);
const rows1 = db.prepare('SELECT v FROM t').all();
assert.strictEqual(rows1.length, 1);
assert.strictEqual(rows1[0].v, 'committed');

// Test rolling back transaction on throw
let caught = false;
try {
  withTransaction(db, () => {
    db.prepare('INSERT INTO t (v) VALUES (?)').run('should rollback');
    throw new Error('tx test rollback');
  });
} catch (e) {
  caught = true;
  assert.strictEqual(e.message, 'tx test rollback');
}
assert.strictEqual(caught, true);
// Hook should not have run for thrown transaction before commit
assert.strictEqual(hookCount, 1);
const rows2 = db.prepare('SELECT v FROM t').all();
assert.strictEqual(rows2.length, 1);
assert.strictEqual(rows2[0].v, 'committed');

db.close();
console.log('OK phase1-tx');
