'use strict';
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');
const cfgPath = path.join(repo, 'docs', 'refactor', 'layers-enforced.json');
const cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, 'utf8')) : {};
const strict = process.argv.includes('--strict');
const errors = [];
const rel = (f) => path.relative(repo, f).replace(/\\/g, '/');
function list(dir, exts, acc) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') list(p, exts, acc); }
    else if (exts.test(e.name)) acc.push(p);
  }
  return acc;
}
const B = path.join(repo, 'electron');
const LAYERS = ['ipc', 'services', 'repositories', 'domain', 'utils', 'integrations', 'printing', 'core', 'bootstrap'];
const ALLOW = {
  ipc: ['bootstrap', 'services', 'utils'],
  services: ['repositories', 'domain', 'utils', 'integrations', 'printing', 'core', 'services'],
  repositories: ['core', 'repositories'],
  domain: ['domain', 'utils'],
  utils: ['utils'],
  integrations: ['integrations', 'core', 'utils'],
  printing: ['printing', 'domain', 'core', 'utils'],
  core: ['core', 'utils'],
  bootstrap: LAYERS.concat(['root']),
  root: LAYERS.concat(['root']),
};
const layerOf = (abs) => { const r = path.relative(B, abs).split(path.sep)[0]; return LAYERS.includes(r) ? r : 'root'; };
const exemptB = new Set(cfg.backendExempt || []);
const ipcOn = new Set(cfg.ipcEnforced || []);

for (const f of list(B, /\.js$/, [])) {
  const r = rel(f);
  if (exemptB.has(r)) continue;
  const layer = layerOf(f);
  if (layer === 'ipc' && !ipcOn.has(r)) continue;
  const text = fs.readFileSync(f, 'utf8');
  const re = /require\(\s*['"]([^'"]+)['"]\s*\)/g;
  let m;
  while ((m = re.exec(text))) {
    const spec = m[1];
    if (spec.startsWith('.')) {
      const target = layerOf(path.resolve(path.dirname(f), spec));
      if (!ALLOW[layer].includes(target)) errors.push(r + ': layer "' + layer + '" must not import layer "' + target + '" (' + spec + ')');
      if (layer === 'services' && /core[\\/]db[\\/]/.test(path.resolve(path.dirname(f), spec)) && !/transaction/.test(spec)) errors.push(r + ': services may only import core/db/transaction');
    } else {
      if (spec === 'electron' && ['services', 'repositories', 'domain', 'utils', 'integrations'].includes(layer)) errors.push(r + ': "' + layer + '" must not require electron');
      if (spec === 'better-sqlite3' && !['core', 'root'].includes(layer)) errors.push(r + ': better-sqlite3 only allowed in core/db and db.js');
      if (spec === 'fs' && ['domain', 'utils', 'repositories'].includes(layer)) errors.push(r + ': "' + layer + '" must not require fs');
    }
  }
  const sql = /\.prepare\(|\.exec\(\s*[`'"]/.test(text);
  if (sql && (layer === 'services' || layer === 'domain' || layer === 'printing' || layer === 'bootstrap' || (layer === 'ipc' && ipcOn.has(r)))) errors.push(r + ': raw SQL not allowed in "' + layer + '"');
  if (layer === 'domain' && (/Date\.now\(/.test(text) || /new Date\(\s*\)/.test(text))) errors.push(r + ': domain must not read the clock (Date.now / new Date())');
  if (layer === 'ipc' && ipcOn.has(r) && /require\(\s*['"](fs|adm-zip|bcryptjs|https|path)['"]\s*\)/.test(text)) errors.push(r + ': enforced ipc file must not require fs/adm-zip/bcryptjs/https/path');
}

if (cfg.frontendEnforce) {
  const S = path.join(repo, 'src');
  const exemptF = new Set(cfg.frontendExempt || []);
  for (const f of list(S, /\.(js|jsx)$/, [])) {
    const r = rel(f);
    if (r.startsWith('src/__tests__/')) continue;
    const text = fs.readFileSync(f, 'utf8');
    if (/electronAPI/.test(text) && !r.startsWith('src/services/api/') && !exemptF.has(r)) errors.push(r + ': electronAPI only allowed in src/services/api');
    if (/^src\/features\/[^/]+\/(?:[^/]+\/)*components\//.test(r) && /from\s+['"][^'"]*services\/api/.test(text)) errors.push(r + ': feature components must not import services/api');
    if (r.startsWith('src/domain/') && /from\s+['"](react|react-dom|react-router-dom)['"]|services\//.test(text)) errors.push(r + ': src/domain must be pure');
  }
}

if (strict) {
  const loxEx = new Set(cfg.locExempt || []);
  if ((cfg.backendExempt || []).length) errors.push('backendExempt must be empty in strict mode');
  if (cfg.frontendEnforce && (cfg.frontendExempt || []).length) errors.push('frontendExempt must be empty in strict mode');
  for (const f of list(B, /\.js$/, []).concat(list(path.join(repo, 'src'), /\.(js|jsx)$/, []))) {
    const r = rel(f);
    if (r.startsWith('src/__tests__/') || loxEx.has(r)) continue;
    const n = fs.readFileSync(f, 'utf8').split(/\r?\n/).length;
    if (n > 300) errors.push(r + ': ' + n + ' lines (max 300)');
  }
}

if (errors.length) { console.error('LAYER VIOLATIONS:\n  ' + errors.join('\n  ')); process.exit(1); }
console.log('OK layers' + (strict ? ' (strict)' : ''));
