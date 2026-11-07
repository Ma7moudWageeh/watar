'use strict';
// usage: node scripts/verify/facts-complete.cjs --through=F11   |   --only=F16
const fs = require('fs'); const path = require('path');
const t = fs.readFileSync(path.resolve(__dirname, '..', '..', 'docs', 'refactor', 'FACTS.md'), 'utf8');
const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const arg = (process.argv.find((a) => a.startsWith('--through=')) || '--through=F11').slice(10);
const last = only ? parseInt(only.slice(1), 10) : parseInt(arg.slice(1), 10);
const first = only ? last : 1;
const bad = [];
for (let n = first; n <= last; n += 1) {
  const m = t.match(new RegExp('## F' + n + '\\b[\\s\\S]*?(?=\\n## F|$)'));
  if (!m || /TODO/.test(m[0]) || m[0].length < 120) bad.push('F' + n);
}
if (bad.length) { console.error('FACTS INCOMPLETE: ' + bad.join(', ')); process.exit(1); }
console.log('OK facts ' + (only ? 'F' + last : 'through F' + last));
