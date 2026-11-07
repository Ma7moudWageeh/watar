'use strict';
const fs = require('fs');
const paths = process.argv.slice(2);
const missing = paths.filter((p) => !fs.existsSync(p));
if (missing.length) {
  console.error('MISSING: ' + missing.join(', '));
  process.exit(1);
}
console.log('OK exists ' + paths.length);
