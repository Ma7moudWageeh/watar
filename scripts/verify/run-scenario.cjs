'use strict';
const path = require('path');
const fs = require('fs');
const util = require('util');
const { boot, makeHelper } = require('./harness/boot.cjs');
const { normalize } = require('./harness/normalize.cjs');

function arg(n) { const i = process.argv.indexOf('--' + n); return i > -1 ? process.argv[i + 1] : null; }

(async () => {
  const root = path.resolve(arg('root'));
  const scenarioPath = path.resolve(arg('scenario'));
  const outPath = path.resolve(arg('out'));
  const out = { steps: [], dumps: {}, console: [], unhandled: [] };
  let seed = 123456789;
  Math.random = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const nodeCrypto = require('crypto');
  nodeCrypto.randomInt = (a, b) => { if (b === undefined) { b = a; a = 0; } return a + Math.floor(Math.random() * (b - a)); };
  const fmt = (x) => (x instanceof Error ? 'Error: ' + x.message : typeof x === 'string' ? x : util.inspect(x, { depth: 2, breakLength: Infinity }));
  for (const k of ['log', 'info', 'warn', 'error']) console[k] = (...a) => { out.console.push(k + ': ' + a.map(fmt).join(' ')); };
  process.on('unhandledRejection', (e) => { out.unhandled.push(String((e && e.message) || e)); });
  let code = 0; let tmp = '';
  try {
    const mod = require(scenarioPath);
    const scenario = typeof mod === 'function' ? { run: mod } : mod;
    const ctl = await boot(root, { seed: scenario.seed });
    tmp = ctl.tmp;
    const h = makeHelper(ctl, out);
    out.bootChannels = Array.from(ctl.handlers.keys()).sort();
    await scenario.run(h);
    await new Promise((r) => setTimeout(r, 200));
    out.callLog = ctl.callLog; out.netLog = ctl.netLog; out.invoked = Array.from(ctl.invoked).sort();
  } catch (e) { out.fatal = String((e && e.stack) || e); code = 1; }
  fs.writeFileSync(outPath, JSON.stringify(normalize(out, { root, tmp }), null, 1));
  process.exit(code);
})();
