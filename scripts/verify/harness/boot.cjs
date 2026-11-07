'use strict';
const path = require('path');
const fs = require('fs');
const { install, jsonSafe } = require('./fakeElectron.cjs');

function dayStr(offset) {
  const d = new Date();
  d.setDate(d.getDate() + (offset || 0));
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

async function settle(ctl, maxMs) {
  let last = -1; let stable = 0; const t0 = Date.now();
  while (Date.now() - t0 < (maxMs || 12000)) {
    await new Promise((r) => setTimeout(r, 100));
    if (ctl.handlers.size === last && last > 0) { stable += 1; if (stable >= 4) return; } else { stable = 0; last = ctl.handlers.size; }
  }
}

async function boot(root, opts) {
  opts = opts || {};
  const ctl = install({ root });
  if (typeof opts.seed === 'function') {
    const Database = require('better-sqlite3');
    const sdb = new Database(ctl.dbPath);
    opts.seed(sdb, ctl);
    sdb.close();
  }
  require(path.join(root, 'electron', 'main.js'));
  await settle(ctl, opts.settleMs);
  return ctl;
}

function makeHelper(ctl, out) {
  const Database = require('better-sqlite3');
  const open = (ro) => new Database(ctl.dbPath, ro ? { readonly: true, fileMustExist: true } : {});
  const h = {
    ctl,
    day: dayStr,
    async invoke(channel, ...args) {
      const fn = ctl.handlers.get(channel);
      if (!fn) throw new Error('NO_HANDLER ' + channel);
      ctl.invoked.add(channel);
      const event = { sender: ctl.windows[0] ? ctl.windows[0].webContents : {} };
      try { return { ok: true, value: jsonSafe(await fn(event, ...args)) }; }
      catch (e) { return { ok: false, threw: String((e && e.message) || e) }; }
    },
    async call(label, channel, ...args) {
      const result = await h.invoke(channel, ...args);
      out.steps.push({ label, channel, result });
      return result;
    },
    sql(text, params) { const db = open(false); const r = db.prepare(text).run(...(params || [])); db.close(); return { changes: r.changes }; },
    query(text, params) { const db = open(true); const r = db.prepare(text).all(...(params || [])); db.close(); return jsonSafe(r); },
    dump(label) {
      const db = open(true);
      const names = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name);
      const snap = {};
      for (const n of names) snap[n] = db.prepare('SELECT * FROM "' + n + '" ORDER BY rowid').all();
      db.close();
      out.dumps[label] = jsonSafe(snap);
    },
    schema(label) {
      const db = open(true);
      const rows = db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").all();
      db.close();
      out.dumps['schema:' + label] = rows.map((r) => ({ type: r.type, name: r.name, sql: String(r.sql || '').replace(/\s+/g, ' ').trim() }));
    },
    tree(label) {
      const acc = [];
      (function walk(dir) {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
          const p = path.join(dir, e.name);
          if (e.isDirectory()) walk(p);
          else if (!/(-wal|-shm)$/.test(e.name)) acc.push(path.relative(ctl.userData, p).replace(/\\/g, '/'));
        }
      })(ctl.userData);
      out.dumps['tree:' + label] = acc.sort();
    },
    tmpFile(name, content) { const p = path.join(ctl.tmp, name); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, content); return p; },
    tmpPath(name) { return path.join(ctl.tmp, name); },
    dialogs(o) { Object.assign(ctl.dialog, o); },
    offline(flag) { ctl.net.offline = !!flag; },
    netHandler(fn) { ctl.net.handler = fn; },
    emitUpdater(evt, payload) { ctl.autoUpdater.emit(evt, payload); },
    record(label, value) { out.steps.push({ label, channel: null, result: jsonSafe(value) }); },
    readText(p) { return fs.readFileSync(p, 'utf8'); },
  };
  return h;
}

module.exports = { boot, makeHelper, dayStr };
