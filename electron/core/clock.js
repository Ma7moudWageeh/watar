'use strict';
// Single time source. Stage 1: system clock. Stage 2 swaps in a tamper-aware monotonic clock.
function now() { return new Date(); }
function nowIso() { return new Date().toISOString(); }
function today() { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
module.exports = { now, nowIso, today };
