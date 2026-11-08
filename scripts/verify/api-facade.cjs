'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { pathToFileURL } = require('url');

const dir = path.resolve(__dirname, '..', '..', 'src', 'services', 'api');
const calls = [];

function rec(parts) {
  return new Proxy(function () {}, {
    get: (t, p) => (typeof p === 'symbol' ? undefined : rec(parts.concat(String(p)))),
    apply: (t, th, args) => {
      calls.push({ path: parts.join('.'), args });
      return 'ok';
    }
  });
}

globalThis.window = { electronAPI: rec([]) };

(async () => {
  let n = 0;
  for (const f of fs.readdirSync(dir).filter((x) => /Api\.js$/.test(x))) {
    const mod = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [name, api] of Object.entries(mod)) {
      for (const [m, fn] of Object.entries(api)) {
        if (typeof fn !== 'function') continue;
        const before = calls.length;
        fn(1, 'x');
        if (calls.length !== before + 1 || JSON.stringify(calls[before].args) !== '[1,"x"]') {
          console.error('FACADE MISMATCH ' + name + '.' + m);
          process.exit(1);
        }
        n += 1;
      }
    }
  }
  fs.writeFileSync(path.join(os.tmpdir(), 'gympro-facade-paths.json'), JSON.stringify(calls.map((c) => c.path).sort()));
  console.log('OK api-facade ' + n + ' methods');
})();
