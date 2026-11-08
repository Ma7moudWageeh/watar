'use strict';
const assert = require('assert');
const path = require('path');
const { getBillAssetPath } = require('../../../electron/core/resourcePaths');

const devEnv = { isPackaged: false, appPath: path.resolve('/fake/repo') };
assert.strictEqual(
  getBillAssetPath('bill.html', devEnv),
  path.join(path.resolve('/fake/repo'), 'bill', 'bill.html')
);
assert.strictEqual(
  getBillAssetPath('logo.png', devEnv),
  path.join(path.resolve('/fake/repo'), 'bill', 'logo.png')
);

const prodEnv = {
  isPackaged: true,
  resourcesPath: path.resolve('/fake/install/resources'),
  appPath: path.resolve('/fake/install/resources/app')
};
assert.strictEqual(
  getBillAssetPath('bill.html', prodEnv),
  path.join(path.resolve('/fake/install/resources/app'), 'bill', 'bill.html')
);
assert.strictEqual(
  getBillAssetPath('logo.png', prodEnv),
  path.join(path.resolve('/fake/install/resources/app'), 'bill', 'logo.png')
);

const prodEnv2 = {
  isPackaged: true,
  resourcesPath: path.resolve('/fake/install/resources')
};
assert.strictEqual(
  getBillAssetPath('bill.html', prodEnv2),
  path.join(path.resolve('/fake/install/resources'), 'app', 'bill', 'bill.html')
);
assert.strictEqual(
  getBillAssetPath('logo.png', prodEnv2),
  path.join(path.resolve('/fake/install/resources'), 'app', 'bill', 'logo.png')
);

console.log('OK 7.2');
