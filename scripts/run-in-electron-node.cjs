'use strict';
// Runs a script with the Electron binary acting as plain Node (same ABI as better-sqlite3).
const { spawnSync } = require('child_process');
const electronBinary = require('electron'); // in plain Node this is the path to electron.exe
const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('usage: node scripts/run-in-electron-node.cjs <script.cjs> [args...]');
  process.exit(2);
}
const env = Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' });
const r = spawnSync(electronBinary, args, { stdio: 'inherit', env, windowsHide: true });
if (r.error) {
  console.error(r.error.message);
  process.exit(1);
}
process.exit(r.status === null ? 1 : r.status);
