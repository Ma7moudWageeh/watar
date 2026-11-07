'use strict';
// usage: node scripts/refactor/loc.cjs            -> prints the 15 largest files in electron/ and src/
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');
const rows = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '__tests__') walk(p); }
    else if (/\.(js|jsx)$/.test(e.name)) rows.push([fs.readFileSync(p, 'utf8').split(/\r?\n/).length, path.relative(repo, p).replace(/\\/g, '/')]);
  }
})(repo + path.sep + 'electron');
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== '__tests__') walk(p); }
    else if (/\.(js|jsx)$/.test(e.name)) rows.push([fs.readFileSync(p, 'utf8').split(/\r?\n/).length, path.relative(repo, p).replace(/\\/g, '/')]);
  }
})(repo + path.sep + 'src');
rows.sort((a, b) => b[0] - a[0]).slice(0, 15).forEach((r) => console.log(String(r[0]).padStart(6) + '  ' + r[1]));
