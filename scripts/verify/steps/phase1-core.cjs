'use strict';
const fs = require('fs'); const path = require('path'); const assert = require('assert');
const el = path.resolve(__dirname, '..', '..', '..', 'electron');
const has = (p) => fs.existsSync(path.join(el, p));
const req = (p) => require(path.join(el, p));
if (has('core/clock.js')) { const c = req('core/clock.js'); assert.strictEqual(typeof c.now().getTime(), 'number'); assert.match(c.today(), /^\d{4}-\d{2}-\d{2}$/); }
if (has('core/events.js')) { const e = req('core/events.js'); let got; e.on('t', (v) => { got = v; }); e.emit('t', 5); assert.strictEqual(got, 5); }
if (has('domain/roles.js')) { const r = req('domain/roles.js'); assert.strictEqual(r.normalizeRole({ id: 1, role: 'admin' }).role, 'owner'); assert.strictEqual(r.normalizeRole({ id: 2, role: 'owner' }).role, 'reception'); }
if (has('bootstrap/startupGates.js')) { const g = req('bootstrap/startupGates.js'); g.runStartupGates().then((r) => { assert.strictEqual(r.ok, true); console.log('OK phase1-core'); }); } else console.log('OK phase1-core');
