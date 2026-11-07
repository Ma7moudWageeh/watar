'use strict';
// usage: node scripts/verify/diff-ipc.cjs [--only=<prefix>] [--self]
//   --self compares baseline vs baseline (determinism check of the scenarios themselves)
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');
const scenDir = path.join(__dirname, 'scenarios');
const outDir = path.join(os.tmpdir(), 'gympro-diff');
fs.mkdirSync(outDir, { recursive: true });
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice(7) : '';
const self = process.argv.includes('--self');
const baselineRoot = path.join(repo, '.baseline');
const currentRoot = self ? baselineRoot : repo;

function run(root, file, out) {
  return spawnSync(process.execPath, [
    path.join(repo, 'scripts', 'run-in-electron-node.cjs'),
    path.join(__dirname, 'run-scenario.cjs'),
    '--root', root, '--scenario', file, '--out', out,
  ], { encoding: 'utf8', timeout: 180000 });
}
function show(x) { const s = JSON.stringify(x); return String(s).slice(0, 220); }
function firstDiff(a, b, p) {
  if (a === b) return null;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return p + ': ' + show(a) + ' != ' + show(b);
  if (Array.isArray(a) !== Array.isArray(b)) return p + ': array vs object';
  const keys = Array.from(new Set(Object.keys(a).concat(Object.keys(b))));
  for (const k of keys) {
    const d = firstDiff(a[k], b[k], p + (Array.isArray(a) ? '[' + k + ']' : '.' + k));
    if (d) return d;
  }
  return null;
}
function load(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }

const files = fs.readdirSync(scenDir).filter((f) => f.endsWith('.scenario.cjs') && (!only || f.startsWith(only))).sort();
if (!files.length) { console.error('NO SCENARIOS MATCH ' + only); process.exit(1); }
let failed = 0;
const union = new Set();
for (const f of files) {
  const file = path.join(scenDir, f);
  const base = path.join(outDir, f + '.base.json');
  const cur = path.join(outDir, f + '.cur.json');
  fs.rmSync(base, { force: true }); fs.rmSync(cur, { force: true });
  const rb = run(baselineRoot, file, base);
  const ob = load(base);
  if (rb.status !== 0 || !ob || ob.fatal) {
    console.error('SCENARIO BROKEN ON BASELINE: ' + f + '\n' + ((ob && ob.fatal) || rb.stderr || rb.stdout || '').slice(0, 2500));
    failed++; continue;
  }
  const rc = run(currentRoot, file, cur);
  const oc = load(cur);
  if (!oc) { console.error('NO OUTPUT FROM CURRENT: ' + f + '\n' + (rc.stderr || rc.stdout || '').slice(0, 2500)); failed++; continue; }
  const d = firstDiff(ob, oc, '$');
  if (d) { console.error('DIFF in ' + f + '\n  first mismatch: ' + d + '\n  files: ' + base + ' | ' + cur); failed++; continue; }
  (oc.invoked || []).forEach((c) => union.add(c));
  console.log('OK diff-ipc ' + f);
}
if (!only && !self) fs.writeFileSync(path.join(outDir, 'invoked-union.json'), JSON.stringify(Array.from(union).sort()));
if (failed) { console.error('diff-ipc FAILED (' + failed + ')'); process.exit(1); }
console.log('OK diff-ipc ' + files.length + ' scenarios');
