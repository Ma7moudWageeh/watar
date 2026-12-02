'use strict';
// Fake "electron" + "electron-updater" + fake network so electron/main.js boots in plain Node.
const Module = require('module');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { EventEmitter } = require('events');

function jsonSafe(v) {
  return JSON.parse(JSON.stringify(v === undefined ? null : v, (k, x) => {
    if (typeof x === 'function') return '[function]';
    if (typeof x === 'bigint') return String(x);
    if (x instanceof Error) return 'Error: ' + x.message;
    if (x && x.type === 'Buffer' && Array.isArray(x.data)) return '[buffer:' + x.data.length + ']';
    return x;
  }));
}

function loose(target, onMissing) {
  return new Proxy(target, {
    get(t, p, r) {
      if (p in t) return Reflect.get(t, p, r);
      if (typeof p === 'symbol' || p === 'then' || p === 'toJSON') return undefined;
      return onMissing(String(p));
    },
  });
}

function install(opts) {
  const root = opts.root;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gympro-verify-'));
  const userData = path.join(tmp, 'userData');
  fs.mkdirSync(userData, { recursive: true });
  const ctl = {
    root, tmp, userData,
    dbPath: path.join(userData, 'gym-pro.db'),
    handlers: new Map(), onChannels: [], invoked: new Set(),
    callLog: [], netLog: [], windows: [], unhandled: [],
    dialog: { save: [], open: [], message: [] },
    net: { offline: false, handler: null },
  };
  const log = (name, args) => { ctl.callLog.push({ call: name, args: jsonSafe(args) }); };
  const noop = (name) => (...a) => { log(name, a); };

  function hole(name) {
    return new Proxy(function () {}, {
      get(_t, p) { if (typeof p === 'symbol' || p === 'then' || p === 'toJSON') return undefined; return hole(name + '.' + String(p)); },
      apply(_t, _this, args) { log(name, args); return hole(name + '()'); },
      construct(_t, args) { log('new ' + name, args); return hole(name + '#'); },
    });
  }

  // ---- app
  const appEvents = new EventEmitter();
  const appBase = {
    getPath(name) { return name === 'userData' ? userData : path.join(tmp, String(name)); },
    getName() { return 'gym-pro'; },
    getVersion() { return require(path.join(root, 'package.json')).version; },
    getAppPath() { return root; },
    isPackaged: false,
    isReady() { return true; },
    whenReady() { return Promise.resolve(); },
    requestSingleInstanceLock() { return true; },
    on(evt, fn) { appEvents.on(evt, fn); if (evt === 'ready') setImmediate(fn); return this; },
    once(evt, fn) { appEvents.once(evt, fn); if (evt === 'ready') setImmediate(fn); return this; },
    quit() { log('app.quit', []); },
    exit() { log('app.exit', []); },
  };
  const app = loose(appBase, (p) => noop('app.' + p));

  // ---- windows
  function makeWebContents(label) {
    const wc = new EventEmitter();
    Object.assign(wc, {
      send: (...a) => log(label + '.send', a),
      executeJavaScript: (...a) => { log(label + '.executeJavaScript', a); return Promise.resolve(undefined); },
      print: (o, cb) => { log(label + '.print', [o]); if (typeof cb === 'function') setImmediate(() => cb(true, '')); },
      printToPDF: (...a) => { log(label + '.printToPDF', a); return Promise.resolve(Buffer.from('PDF')); },
      insertCSS: (...a) => { log(label + '.insertCSS', a); return Promise.resolve('css'); },
      getPrintersAsync: () => Promise.resolve([]),
      getPrinters: () => [],
      isDestroyed: () => false,
    });
    return loose(wc, (p) => noop(label + '.' + p));
  }
  let winSeq = 0;
  class BrowserWindow extends EventEmitter {
    constructor(options) {
      super();
      this._label = 'win' + (++winSeq);
      log(this._label + '.new', [options]);
      this.webContents = makeWebContents(this._label + '.webContents');
      ctl.windows.push(this);
      return loose(this, (p) => noop(this._label + '.' + p));
    }
    loadFile(f, o) { log(this._label + '.loadFile', [f, o]); setImmediate(() => this.webContents.emit('did-finish-load')); return Promise.resolve(); }
    loadURL(u, o) { log(this._label + '.loadURL', [u, o]); setImmediate(() => this.webContents.emit('did-finish-load')); return Promise.resolve(); }
    isDestroyed() { return false; }
    isMinimized() { return false; }
    close() { log(this._label + '.close', []); this.emit('closed'); }
    destroy() { log(this._label + '.destroy', []); }
  }
  BrowserWindow.getAllWindows = () => ctl.windows;
  BrowserWindow.fromWebContents = () => ctl.windows[0] || null;

  // ---- ipc, dialog, shell
  const ipcMain = {
    handle(ch, fn) { if (ctl.handlers.has(ch)) throw new Error('Attempted to register a second handler for ' + ch); ctl.handlers.set(ch, fn); },
    handleOnce(ch, fn) { ctl.handlers.set(ch, fn); },
    removeHandler(ch) { ctl.handlers.delete(ch); },
    on(ch) { ctl.onChannels.push(ch); },
    once(ch) { ctl.onChannels.push(ch); },
    removeAllListeners() {},
  };
  const dialog = {
    showSaveDialog: async (...a) => { log('dialog.showSaveDialog', a.filter((x) => !(x instanceof EventEmitter))); const p = ctl.dialog.save.shift(); return p ? { canceled: false, filePath: p } : { canceled: true }; },
    showOpenDialog: async (...a) => { log('dialog.showOpenDialog', a.filter((x) => !(x instanceof EventEmitter))); const p = ctl.dialog.open.shift(); return p ? { canceled: false, filePaths: [p] } : { canceled: true, filePaths: [] }; },
    showMessageBox: async (...a) => { log('dialog.showMessageBox', a.filter((x) => !(x instanceof EventEmitter))); return { response: ctl.dialog.message.length ? ctl.dialog.message.shift() : 0, checkboxChecked: false }; },
    showErrorBox: (...a) => log('dialog.showErrorBox', a),
  };
  const shell = {
    openExternal: async (...a) => { log('shell.openExternal', a); },
    openPath: async (...a) => { log('shell.openPath', a); return ''; },
    showItemInFolder: (...a) => log('shell.showItemInFolder', a),
  };

  // ---- network (offline switch + recorded requests)
  function offlineError(host) { return Object.assign(new Error('getaddrinfo ENOTFOUND ' + (host || 'host')), { code: 'ENOTFOUND' }); }
  function makeRequest(kind, args) {
    let url = null; let options = {}; let cb = null;
    for (const x of args) {
      if (typeof x === 'string' || x instanceof URL) url = x;
      else if (typeof x === 'function') cb = x;
      else if (x && typeof x === 'object') options = x;
    }
    const req = new EventEmitter();
    const chunks = [];
    const entry = { kind, url: url ? String(url) : null, method: options.method || 'GET', host: options.hostname || options.host || null, path: options.path || null, headers: Object.keys(options.headers || {}).sort() };
    ctl.netLog.push(entry);
    req.write = (c) => { chunks.push(Buffer.from(c)); return true; };
    req.setTimeout = () => req; req.setHeader = () => {}; req.destroy = () => {}; req.abort = () => {};
    req.end = (c) => {
      if (c) chunks.push(Buffer.from(c));
      entry.bodyHead = Buffer.concat(chunks).toString('latin1').slice(0, 400).replace(/[^\x20-\x7e\r\n]/g, '?').replace(/\?{2,}/g, '?');
      setImmediate(() => {
        if (ctl.net.offline) { req.emit('error', offlineError(entry.host)); return; }
        const r = ctl.net.handler ? ctl.net.handler(entry) : { status: 200, body: '{"ok":true,"result":{"message_id":1}}' };
        if (r.error) { req.emit('error', new Error(r.error)); return; }
        const res = new EventEmitter();
        res.statusCode = r.status; res.headers = {}; res.setEncoding = () => {}; res.resume = () => {};
        if (cb) cb(res);
        req.emit('response', res);
        setImmediate(() => { res.emit('data', Buffer.from(r.body)); res.emit('end'); });
      });
    };
    return req;
  }
  for (const [name, kind] of [['https', 'https'], ['http', 'http']]) {
    const mod = require(name);
    mod.request = (...a) => makeRequest(kind, a);
    mod.get = (...a) => { const r = makeRequest(kind, a); r.end(); return r; };
  }
  globalThis.fetch = async (u, init) => {
    ctl.netLog.push({ kind: 'fetch', url: String(u), method: (init && init.method) || 'GET' });
    if (ctl.net.offline) throw offlineError(String(u));
    const r = ctl.net.handler ? ctl.net.handler({ url: String(u) }) : { status: 200, body: '{"ok":true,"result":{}}' };
    return new Response(r.body, { status: r.status });
  };
  const dns = require('dns');
  dns.lookup = (host, o, cb) => { if (typeof o === 'function') cb = o; setImmediate(() => (ctl.net.offline ? cb(offlineError(host)) : cb(null, '127.0.0.1', 4))); };
  dns.resolve = (host, ...rest) => { const cb = rest[rest.length - 1]; setImmediate(() => (ctl.net.offline ? cb(offlineError(host)) : cb(null, ['127.0.0.1']))); };
  dns.promises.lookup = async (host) => { if (ctl.net.offline) throw offlineError(host); return { address: '127.0.0.1', family: 4 }; };
  dns.promises.resolve = async (host) => { if (ctl.net.offline) throw offlineError(host); return ['127.0.0.1']; };
  const nodeNet = require('net');
  nodeNet.connect = nodeNet.createConnection = (...a) => {
    const s = new EventEmitter();
    s.setTimeout = () => s; s.destroy = () => {}; s.end = () => {}; s.write = () => true; s.setKeepAlive = () => s; s.unref = () => s;
    ctl.netLog.push({ kind: 'tcp', args: jsonSafe(a.filter((x) => typeof x !== 'function')) });
    setImmediate(() => { if (ctl.net.offline) s.emit('error', Object.assign(new Error('ECONNREFUSED'), { code: 'ECONNREFUSED' })); else s.emit('connect'); });
    return s;
  };

  // ---- updater
  ctl.autoUpdater = loose(Object.assign(new EventEmitter(), {
    autoDownload: true, autoInstallOnAppQuit: true, logger: null,
    checkForUpdates: async () => null, checkForUpdatesAndNotify: async () => null,
    downloadUpdate: async () => [], quitAndInstall: () => { log('autoUpdater.quitAndInstall', []); },
  }), (p) => noop('autoUpdater.' + p));

  const net = { isOnline: () => !ctl.net.offline, request: (...a) => makeRequest('electron-net', a) };
  const nativeImage = {
    createFromPath: () => ({ isEmpty: () => true }),
    createEmpty: () => ({ isEmpty: () => true }),
    createFromBuffer: () => ({ isEmpty: () => true }),
    createFromDataURL: () => ({ isEmpty: () => true }),
  };
  const testLicenseService = {
    initialize: async () => ({ state: 'ACTIVE', allowAppAccess: true, allowBackupExport: true, ownerBanner: null }),
    getStatus: async () => ({ state: 'ACTIVE', allowAppAccess: true, allowBackupExport: true, ownerBanner: null }),
    activate: async () => ({ success: true }),
    heartbeat: async () => ({ ok: true }),
    getOwnerBanner: async () => null,
    syncTelegramChatId: async () => ({ ok: true }),
    onStatusChange: () => () => {},
    shutdown: async () => {},
  };

  const electronStub = loose({ app, BrowserWindow, ipcMain, dialog, shell, net, nativeImage, clipboard: { writeText: noop('clipboard.writeText') }, __testLicenseService: testLicenseService }, (p) => hole('electron.' + p));

  const origLoad = Module._load;
  Module._load = function (request) {
    if (request === 'electron') return electronStub;
    if (request === 'electron-updater') return { autoUpdater: ctl.autoUpdater };
    return origLoad.apply(this, arguments);
  };
  return ctl;
}

module.exports = { install, jsonSafe };
