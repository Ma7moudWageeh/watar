'use strict';
const beforeCommitHooks = [];
function onBeforeCommit(fn) { beforeCommitHooks.push(fn); }
function withTransaction(db, fn) {
  const tx = db.transaction((...args) => {
    const result = fn(...args);
    for (const hook of beforeCommitHooks) hook(db);
    return result;
  });
  return tx();
}
module.exports = { withTransaction, onBeforeCommit };
