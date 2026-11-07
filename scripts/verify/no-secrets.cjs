'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const skip = new Set(['node_modules', '.git', '.baseline', 'dist', 'release', 'out']);
const patterns = [/ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /gho_[A-Za-z0-9]{20,}/];
const hits = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!/\.(js|cjs|mjs|jsx|json|md|yml|yaml|ps1|html|txt|env)$/i.test(e.name)) continue;
    const text = fs.readFileSync(p, 'utf8');
    for (const re of patterns) if (re.test(text)) hits.push(path.relative(root, p));
  }
}
walk(root);
if (hits.length) {
  console.error('SECRET FOUND IN: ' + Array.from(new Set(hits)).join(', '));
  process.exit(1);
}
console.log('OK no-secrets');
