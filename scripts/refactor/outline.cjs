'use strict';
// usage: node scripts/refactor/outline.cjs <file>     |     node scripts/refactor/outline.cjs --all
// --all writes docs/refactor/outlines/<flat-name>.txt for every file under .baseline/electron and .baseline/src
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');

function outline(file) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const out = ['FILE ' + path.relative(repo, file).replace(/\\/g, '/') + '  LOC ' + lines.length];
  const handlers = [];
  lines.forEach((ln, i) => {
    const n = i + 1; let m;
    if ((m = ln.match(/ipcMain\.(handle|on)\(\s*['"]([^'"]+)['"]/))) { handlers.push({ n, name: m[2] }); out.push('L' + n + ' IPC ' + m[2]); }
    else if ((m = ln.match(/^(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)/))) out.push('L' + n + ' FUNCTION ' + m[1]);
    else if ((m = ln.match(/^\s{0,2}(?:export\s+default\s+)?(?:function|const)\s+([A-Z][A-Za-z0-9]*)\s*(?:=|\()/))) out.push('L' + n + ' COMPONENT ' + m[1]);
    else if ((m = ln.match(/^(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s*)?(?:\(|function|[A-Za-z0-9_$]+\s*=>)/))) out.push('L' + n + ' ARROW ' + m[1]);
    if (/^(?:import\s|.*=\s*require\()/.test(ln)) out.push('L' + n + ' IMPORT ' + ln.trim().slice(0, 110));
    if ((m = ln.match(/window\.electronAPI[A-Za-z0-9_.?]*/))) out.push('L' + n + ' API ' + m[0]);
    if (/useState\(/.test(ln)) out.push('L' + n + ' STATE ' + ln.trim().slice(0, 90));
    if (/useEffect\(/.test(ln)) out.push('L' + n + ' EFFECT');
    if (/sessionStorage|localStorage/.test(ln)) out.push('L' + n + ' STORAGE ' + ln.trim().slice(0, 100));
    if (/['"]owner['"]|isOwner/.test(ln)) out.push('L' + n + ' ROLE ' + ln.trim().slice(0, 100));
    if (/\.prepare\(/.test(ln)) out.push('L' + n + ' SQL ' + ln.trim().slice(0, 100));
    if (/setInterval|setTimeout/.test(ln)) out.push('L' + n + ' TIMER ' + ln.trim().slice(0, 80));
    if (/module\.exports|export default/.test(ln)) out.push('L' + n + ' EXPORT ' + ln.trim().slice(0, 100));
  });
  out.push('--- HANDLER RANGES ---');
  handlers.forEach((h, i) => { const end = i + 1 < handlers.length ? handlers[i + 1].n - 1 : lines.length; out.push('L' + h.n + '-L' + end + ' ' + h.name + ' (' + (end - h.n + 1) + ' lines)'); });
  return out.join('\n') + '\n';
}
function walk(dir, acc) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc); else if (/\.(js|jsx)$/.test(e.name)) acc.push(p);
  }
  return acc;
}
if (process.argv[2] === '--all') {
  const dest = path.join(repo, 'docs', 'refactor', 'outlines');
  fs.mkdirSync(dest, { recursive: true });
  const files = walk(path.join(repo, '.baseline', 'electron'), []).concat(walk(path.join(repo, '.baseline', 'src'), []));
  for (const f of files) fs.writeFileSync(path.join(dest, path.relative(path.join(repo, '.baseline'), f).replace(/[\\/]/g, '__') + '.txt'), outline(f));
  console.log('OK outlines ' + files.length);
} else {
  process.stdout.write(outline(path.resolve(process.argv[2])));
}
