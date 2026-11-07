'use strict';
const fs = require('fs'); const os = require('os'); const path = require('path');
const j = JSON.parse(fs.readFileSync(path.join(os.tmpdir(), 'gympro-diff', '00-boot.scenario.cjs.base.json'), 'utf8'));
if (j.bootChannels.length !== 82) { console.error('boot channels: ' + j.bootChannels.length); process.exit(1); }
console.log('OK boot-count 82');
