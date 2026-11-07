'use strict';
// usage: node scripts/verify/gate.cjs fast|main|ui|all [--only=<name>]
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');
const level = process.argv[2];
if (!['fast', 'main', 'ui', 'all'].includes(level)) { console.error('usage: gate.cjs fast|main|ui|all [--only=<name>]'); process.exit(2); }
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice(7) : '';

function run(label, cmd, args, shell) {
  process.stdout.write('[gate] ' + label + ' ... ');
  const r = spawnSync(cmd, args, { cwd: repo, encoding: 'utf8', shell: !!shell, timeout: 900000 });
  if (r.status !== 0) {
    console.log('FAIL');
    console.log((r.stdout || '').slice(-4000));
    console.log((r.stderr || '').slice(-4000));
    process.exit(1);
  }
  console.log('ok');
  return r;
}
function walk(dir, re, acc) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p, re, acc); } else if (re.test(e.name)) acc.push(p);
  }
  return acc;
}
const node = process.execPath;
const v = (name) => path.join('scripts', 'verify', name);

const syntaxFiles = walk(path.join(repo, 'electron'), /\.js$/, []).concat(walk(path.join(repo, 'scripts', 'verify'), /\.cjs$/, []), walk(path.join(repo, 'scripts', 'refactor'), /\.cjs$/, []));
process.stdout.write('[gate] syntax (' + syntaxFiles.length + ' files) ... ');
for (const f of syntaxFiles) {
  const r = spawnSync(node, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) { console.log('FAIL\n' + f + '\n' + r.stderr); process.exit(1); }
}
console.log('ok');
run('no-secrets', node, [v('no-secrets.cjs')]);
run('no-long-dash', node, [v('no-long-dash.cjs')]);
run('frozen-hashes', node, [v('frozen-hashes.cjs')]);
run('layers', node, [v('layers.cjs')]);

if (level === 'main' || level === 'all') {
  run('ipc-contract', node, [path.join('scripts', 'run-in-electron-node.cjs'), v('ipc-contract.cjs')]);
  run('diff-ipc' + (only ? ' --only=' + only : ''), node, [v('diff-ipc.cjs')].concat(only ? ['--only=' + only] : []));
  if (!only) run('coverage-channels', node, [v('coverage-channels.cjs')]);
}
if (level === 'ui' || level === 'all') {
  if (!fs.existsSync(path.join(repo, 'node_modules', 'vitest'))) { console.error('vitest is not installed (Step 10.2 not done yet)'); process.exit(1); }
  run('vitest' + (only ? ' ' + only : ''), 'npx vitest run' + (only ? ' ' + only : ''), [], true);
}
run('vite build', 'npx vite build', [], true);
console.log('GATE PASSED ' + level);
