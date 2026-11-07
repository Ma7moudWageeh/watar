'use strict';
const path = require('path');
const { app } = require('electron');
function getUserDataDir() { return app.getPath('userData'); }
function getDbPath() { return path.join(getUserDataDir(), 'gym-pro.db'); }
module.exports = { getUserDataDir, getDbPath };
