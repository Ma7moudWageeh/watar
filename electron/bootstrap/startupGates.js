'use strict';
// Stage 2 seam: each gate is async () => ({ ok: true }) or ({ ok: false, reason }). EMPTY in Stage 1.
const gates = [];
function registerGate(fn) { gates.push(fn); }
async function runStartupGates() {
  for (const gate of gates) {
    const r = await gate();
    if (!r || r.ok !== true) return { ok: false, reason: (r && r.reason) || 'blocked' };
  }
  return { ok: true };
}
module.exports = { registerGate, runStartupGates };
