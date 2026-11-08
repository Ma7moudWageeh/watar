'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');

const root = path.resolve(__dirname, '..', '..');
const facadePathsFile = path.join(os.tmpdir(), 'gympro-facade-paths.json');

if (!fs.existsSync(facadePathsFile)) {
  console.error('Missing facade paths file. Run api-facade.cjs first.');
  process.exit(1);
}

const facadePaths = new Set(JSON.parse(fs.readFileSync(facadePathsFile, 'utf8')));

function walk(dir) {
  let res = [];
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) res = res.concat(walk(p));
    else if (/\.(js|jsx)$/.test(f)) res.push(p);
  }
  return res;
}

const baselineFiles = walk(path.join(root, '.baseline', 'src'));
const found = new Set();
const re = /window\.electronAPI\.([A-Za-z0-9_.?]+)/g;

for (const file of baselineFiles) {
  const content = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = re.exec(content))) {
    let p = m[1].replace(/\?/g, '').replace(/\.$/, '');
    if (p) found.add(p);
  }
}

const missing = [];
for (const p of found) {
  if (!facadePaths.has(p)) {
    const isPrefix = Array.from(facadePaths).some((fp) => fp.startsWith(p + '.'));
    if (!isPrefix) {
      missing.push(p);
    }
  }
}

if (missing.length > 0) {
  console.error('FACADE COVERAGE MISSING: ' + missing.join(', '));
  process.exit(1);
}

console.log('OK facade-coverage ' + found.size + ' paths');
