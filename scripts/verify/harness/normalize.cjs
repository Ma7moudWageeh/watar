'use strict';
function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function makeStr(ctx) {
  const tmpRe = ctx.tmp ? new RegExp(esc(ctx.tmp.replace(/\\/g, '/')), 'gi') : null;
  const rootRe = ctx.root ? new RegExp(esc(ctx.root.replace(/\\/g, '/')), 'gi') : null;
  return function str(s) {
    let x = s.replace(/\\/g, '/');
    if (tmpRe) x = x.replace(tmpRe, '<TMP>');
    if (rootRe) x = x.replace(rootRe, '<ROOT>');
    x = x.replace(/(?<=^|\b|_)\d{4}-\d{2}-\d{2}[T_ ]\d{2}[-:.]\d{2}(?:[-:.]\d{2})?(?:\.\d+)?Z?/g, '<TS>');
    x = x.replace(/(?:^|\b|\s)[\u0660-\u06690-9]{1,2}:[\u0660-\u06690-9]{2}(?::[\u0660-\u06690-9]{2})?(?:\s*[\u0635\u0645APMapm\.]+)?(?:\b|\s|$)/g, '<TIME>');
    x = x.replace(/\b\d{8}[-_T]\d{6}\b/g, '<STAMP>');
    x = x.replace(/(?<=\D|^)\d{13}(?=\D|$)/g, '<MS>');
    x = x.replace(/\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/g, '<HASH>');
    x = x.replace(/-{2,}[A-Za-z0-9]{16,}/g, '<BOUNDARY>');
    x = x.replace(/gympro-verify-[A-Za-z0-9]+/g, '<TMPDIR>');
    return x;
  };
}
function walk(v, str, key) {
  if (typeof v === 'string') return str(v);
  if (typeof v === 'number' && Number.isInteger(v) && v >= 1e12 && v < 1e13) return '<MS>';
  if (Array.isArray(v)) {
    let arr = v;
    if (key === 'console') arr = arr.filter((x) => typeof x !== 'string' || !x.includes('[AutoBackup]'));
    return arr.map((x) => walk(x, str, key));
  }
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) o[str(k)] = walk(v[k], str, k);
    return o;
  }
  return v;
}
function normalize(value, ctx) { return walk(value, makeStr(ctx)); }
module.exports = { normalize };
