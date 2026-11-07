'use strict';
// usage: node scripts/refactor/unused.cjs <file>  -> prints declared names that are never used again
const fs = require('fs');
const text = fs.readFileSync(process.argv[2], 'utf8');
const names = new Set();
let m;
const reA = /^\s*(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=/gm;
const reB = /^\s*(?:const|let|var)\s*\{([^}]+)\}\s*=/gm;
const reC = /^\s*(?:async\s+)?function\s+([A-Za-z0-9_$]+)/gm;
while ((m = reA.exec(text))) names.add(m[1]);
while ((m = reB.exec(text))) m[1].split(',').forEach((s) => { const n = s.split(':').pop().trim(); if (n) names.add(n); });
while ((m = reC.exec(text))) names.add(m[1]);
const unused = Array.from(names).filter((n) => (text.match(new RegExp('(?<![A-Za-z0-9_$.])' + n.replace(/\$/g, '\\$') + '(?![A-Za-z0-9_$])', 'g')) || []).length <= 1);
console.log(unused.length ? 'UNUSED: ' + unused.join(', ') : 'NONE UNUSED');
