'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const re = /[\u2013\u2014]/g;
function files(dir, exts, acc) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') files(p, exts, acc); }
    else if (exts.test(e.name)) acc.push(p);
  }
  return acc;
}
function count(list) {
  let n = 0;
  for (const f of list) { const m = fs.readFileSync(f, 'utf8').match(re); if (m) n += m.length; }
  return n;
}
const code = /\.(js|cjs|jsx|json)$/;
const cur = count(files(path.join(root, 'electron'), code, []).concat(files(path.join(root, 'src'), code, [])));
const baseDir = path.join(root, '.baseline');
const base = count(files(path.join(baseDir, 'electron'), code, []).concat(files(path.join(baseDir, 'src'), code, [])));
const strict = []
  .concat(files(path.join(root, 'scripts', 'verify'), /\.cjs$/, []))
  .concat(files(path.join(root, 'scripts', 'refactor'), /\.cjs$/, []))
  .concat(files(path.join(root, '.agents'), /\.md$/, []))
  .concat(files(path.join(root, 'docs', 'refactor'), /(FACTS|PROGRESS|SMOKE-CHECKLIST|ARCHITECTURE|STAGE2-GUIDE|REFACTORING_MASTER_PLAN)\.md$/, []));
const bad = strict.filter((f) => re.test(fs.readFileSync(f, 'utf8')));
re.lastIndex = 0;
if (fs.existsSync(baseDir) && cur > base) {
  console.error('LONG DASH COUNT INCREASED: baseline ' + base + ', now ' + cur);
  process.exit(1);
}
if (bad.length) {
  console.error('LONG DASH IN: ' + bad.map((f) => path.relative(root, f)).join(', '));
  process.exit(1);
}
console.log('OK no-long-dash');
