'use strict';
// usage: node scripts/verify/frozen-hashes.cjs            (verify)
//        node scripts/verify/frozen-hashes.cjs --write    (record all, Step 0.12 only)
//        node scripts/verify/frozen-hashes.cjs --write --only=package.json   (Step 10.2 only)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const repo = path.resolve(__dirname, '..', '..');
const file = path.join(repo, 'docs', 'refactor', 'frozen-hashes.json');
const list = ['electron/preload.js', 'electron/package.json', 'bill/bill.html', 'bill/logo.png', 'src/index.css', 'tailwind.config.js', 'postcss.config.js', 'vite.config.js', 'electron-builder.yml', 'index.html', 'package.json'];
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(repo, p))).digest('hex');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
if (process.argv.includes('--write')) {
  const cur = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  for (const p of list) if (!onlyArg || onlyArg.slice(7) === p) cur[p] = sha(p);
  fs.writeFileSync(file, JSON.stringify(cur, null, 2));
  console.log('OK frozen-hashes written');
  process.exit(0);
}
const rec = JSON.parse(fs.readFileSync(file, 'utf8'));
const bad = list.filter((p) => rec[p] !== sha(p));
if (bad.length) { console.error('FROZEN FILE CHANGED: ' + bad.join(', ')); process.exit(1); }
console.log('OK frozen-hashes ' + list.length);
