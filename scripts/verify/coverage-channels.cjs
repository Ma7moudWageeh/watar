'use strict';
// Every one of the 82 channels must be invoked by at least one scenario (except listed exclusions).
const fs = require('fs');
const os = require('os');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');
const contract = JSON.parse(fs.readFileSync(path.join(repo, 'docs', 'refactor', 'ipc-contract.json'), 'utf8')).channels;
const exclPath = path.join(__dirname, 'scenarios', 'coverage-exclusions.json');
const excl = fs.existsSync(exclPath) ? Object.keys(JSON.parse(fs.readFileSync(exclPath, 'utf8'))) : [];
const unionPath = path.join(os.tmpdir(), 'gympro-diff', 'invoked-union.json');
if (!fs.existsSync(unionPath)) { console.error('Run diff-ipc.cjs without --only first.'); process.exit(1); }
const union = new Set(JSON.parse(fs.readFileSync(unionPath, 'utf8')));
const missing = contract.filter((c) => !union.has(c) && !excl.includes(c));
if (missing.length) { console.error('CHANNELS NOT COVERED BY ANY SCENARIO: ' + missing.join(', ')); process.exit(1); }
console.log('OK coverage ' + (contract.length - excl.length) + '/' + contract.length + ' channels (' + excl.length + ' excluded)');
