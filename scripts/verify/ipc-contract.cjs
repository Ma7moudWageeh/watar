'use strict';
const path = require('path');
const fs = require('fs');
const repo = path.resolve(__dirname, '..', '..');
const { boot } = require('./harness/boot.cjs');
(async () => {
  const ctl = await boot(repo, {});
  const actual = Array.from(ctl.handlers.keys()).sort();
  const expected = JSON.parse(fs.readFileSync(path.join(repo, 'docs', 'refactor', 'ipc-contract.json'), 'utf8')).channels.slice().sort();
  const missing = expected.filter((c) => !actual.includes(c));
  const extra = actual.filter((c) => !expected.includes(c));
  if (missing.length || extra.length || actual.length !== expected.length) {
    console.error('IPC CONTRACT BROKEN. missing: [' + missing.join(', ') + '] extra: [' + extra.join(', ') + '] count: ' + actual.length);
    process.exit(1);
  }
  console.log('OK ipc-contract ' + expected.length + ' channels');
  process.exit(0);
})().catch((e) => { console.error(String((e && e.stack) || e)); process.exit(1); });
