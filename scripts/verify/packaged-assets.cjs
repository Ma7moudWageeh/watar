'use strict';
const path = require('path');
const fs = require('fs');

const outDir = process.argv[2] || path.join(__dirname, '..', '..', 'dist', 'installers', 'win-unpacked');

if (!fs.existsSync(outDir)) {
  console.error('Packaged output directory not found: ' + outDir);
  process.exit(1);
}

const resourcesPath = path.join(outDir, 'resources');
const { getBillAssetPath } = require('../../electron/core/resourcePaths');

const env = {
  isPackaged: true,
  resourcesPath,
  appPath: path.join(resourcesPath, 'app'),
};

const billHtml = getBillAssetPath('bill.html', env);
const billLogo = getBillAssetPath('logo.png', env);

if (!fs.existsSync(billHtml)) {
  console.error('MISSING PACKAGED ASSET: bill.html at ' + billHtml);
  process.exit(1);
}

if (!fs.existsSync(billLogo)) {
  console.error('MISSING PACKAGED ASSET: logo.png at ' + billLogo);
  process.exit(1);
}

console.log('OK packaged-assets (bill.html, logo.png verified in ' + outDir + ')');
