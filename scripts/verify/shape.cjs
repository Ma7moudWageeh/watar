'use strict';
// usage: node scripts/verify/shape.cjs <file> <factoryName> <method1,method2,...>
const path = require('path');
const [file, factory, methods] = process.argv.slice(2);
const mod = require(path.resolve(file));
if (typeof mod[factory] !== 'function') {
  console.error('FACTORY MISSING: ' + factory);
  process.exit(1);
}
const stmt = { all: () => [], get: () => undefined, run: () => ({ changes: 0, lastInsertRowid: 0 }), iterate: () => [] };
const fakeDb = { prepare: () => stmt, exec: () => {}, transaction: (fn) => fn, pragma: () => [] };
function deep() {
  return new Proxy(function () {}, {
    get: (t, p) => (typeof p === 'symbol' ? undefined : deep()),
    apply: () => deep(),
  });
}
const arg = new Proxy(fakeDb, { get: (t, p) => (p in t ? t[p] : deep()) });
const obj = mod[factory](arg);
const want = (methods || '').split(',').filter(Boolean);
const missing = want.filter((m) => typeof obj[m] !== 'function');
if (missing.length) {
  console.error('METHODS MISSING: ' + missing.join(','));
  process.exit(1);
}
console.log('OK shape ' + path.basename(file) + ' (' + want.length + ' methods)');
