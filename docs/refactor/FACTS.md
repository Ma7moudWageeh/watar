# GYM PRO CODEBASE FACTS (GROUND TRUTH RECON)

This document records machine-verified static facts about the baseline implementation (`.baseline/`).
Rules: exact file paths, line numbers, function names, and exact strings only. No opinions. No long dashes (U+2013/U+2014).

---

## F1: IPC Module Exports and main.js Wiring

In `.baseline/electron/main.js`, all 14 IPC modules are loaded inside `app.whenReady().then(...)` (lines 111-126).
All 14 IPC modules execute side-effect registrations on `ipcMain.handle` (and `ipcMain.on`) at the file root when required.
None of the 14 IPC files export a function; none define `module.exports` (their `module.exports` evaluates to `{}`).

Exact call order and line numbers in `main.js`:
1. Line 112: `require('./ipc/auth.ipc');` -> registers 9 channels (`auth:*`)
2. Line 113: `require('./ipc/packages.ipc');` -> registers 6 channels (`packages:*`)
3. Line 114: `require('./ipc/clients.ipc');` -> registers 12 channels (`clients:*`)
4. Line 115: `require('./ipc/subscriptions.ipc');` -> registers 9 channels (`subscriptions:*`, `checkin:create`)
5. Line 116: `require('./ipc/payments.ipc');` -> registers 2 channels (`payments:*`)
6. Line 117: `require('./ipc/bodyProgress.ipc');` -> registers 3 channels (`bodyProgress:*`)
7. Line 118: `require('./ipc/expenses.ipc');` -> registers 3 channels (`expenses:*`)
8. Line 119: `require('./ipc/alerts.ipc');` -> registers 6 channels (`alerts:*`, `notifications:*`)
9. Line 120: `require('./ipc/reports.ipc');` -> registers 4 channels (`reports:*`)
10. Line 121: `require('./ipc/backup.ipc');` -> registers 21 channels (`backup:*`, `system:openExternal`)
11. Line 122: `require('./ipc/print.ipc');` -> registers 1 channel (`print:receipt`)
12. Line 123: `require('./ipc/updater.ipc');` -> registers 3 channels (`updater:*`)
13. Line 124: `require('./ipc/shell.ipc');` -> registers 1 channel (`shell:openExternal`)
14. Line 125: `require('./ipc/settings.ipc');` -> registers 2 channels (`settings:*`)

Total registered channels: 82.

---

## F2: Database Facade Exports and IPC Import Patterns

Source: `.baseline/electron/db.js` (293 lines).
`db.js` exports the `better-sqlite3` instance as the default export (`module.exports = db;`), augmented with 5 named function exports:
- `module.exports` (default): Database instance connected to `gym-pro.db` with WAL mode (`journal_mode = WAL`).
- `module.exports.ensureSchemaIntegrity`: function `ensureSchemaIntegrity(dbInstance)` (line 66)
- `module.exports.syncAllSubscriptionStatuses`: function `syncAllSubscriptionStatuses(dbInstance)` (line 259)
- `module.exports.unfreezeSubscriptionRecord`: function `unfreezeSubscriptionRecord(target, sub, today)` (line 219)
- `module.exports.addDays`: function `addDays(dateStr, days)` (line 202)
- `module.exports.daysBetween`: function `daysBetween(fromDateStr, toDateStr)` (line 208)

How IPC files import the database:
12 of the 14 IPC modules import the database instance via standard CommonJS default assignment:
- `alerts.ipc.js` (line 2): `const db = require('../db');`
- `auth.ipc.js` (line 3): `const db = require('../db');`
- `backup.ipc.js` (line 15): `const db = require('../db');` (also imports `const { syncAllSubscriptionStatuses } = require('../db');` if needed)
- `bodyProgress.ipc.js` (line 2): `const db = require('../db');`
- `clients.ipc.js` (line 2): `const db = require('../db');`
- `expenses.ipc.js` (line 2): `const db = require('../db');`
- `packages.ipc.js` (line 2): `const db = require('../db');`
- `payments.ipc.js` (line 2): `const db = require('../db');`
- `print.ipc.js` (line 4): `const db = require('../db');`
- `reports.ipc.js` (line 2): `const db = require('../db');`
- `settings.ipc.js` (line 2): `const db = require('../db');`
- `subscriptions.ipc.js` (line 2): `const db = require('../db');` (also imports `syncAllSubscriptionStatuses`, `unfreezeSubscriptionRecord` from `../db`)

The remaining 2 IPC modules do not touch the database:
- `shell.ipc.js`: requires only `electron.shell`
- `updater.ipc.js`: requires only `electron-updater.autoUpdater`

---

## F3: Startup Sequence in main.js

Source: `.baseline/electron/main.js` (136 lines).
The exact sequential startup lifecycle executes as follows:

1. Top-level imports (lines 1-4):
   - `const { app, BrowserWindow, nativeImage } = require('electron');`
   - `const path = require('path');`
   - `const fs = require('fs');`
   - `const { autoUpdater } = require('electron-updater');`

2. Updater configuration (lines 6-15):
   - `autoUpdater.autoDownload = false;` (line 6)
   - `autoUpdater.autoInstallOnAppQuit = true;` (line 7)
   - If `process.env.NODE_ENV === 'development' || process.env.TEST_UPDATE === 'true'` (lines 9-15): sets `forceDevUpdateConfig = true` and `feedURL` to `'http://localhost:8080/'`.

3. Environment derivation (line 19):
   - `const isDev = !app.isPackaged;`

4. Helper definitions (lines 21-103):
   - `resolveAppIcon()` (lines 21-42): searches potential icon paths (`build/icon.ico`, `public/icon.ico`, etc.).
   - `createWindow()` (lines 44-103): instantiates main `BrowserWindow` (1280x800, min 1024x700, bg `#111111`, preload `preload.js`).
     - Loads URL `http://localhost:5175` in dev, or file `../dist/index.html` in production.
     - Binds 6 autoUpdater event listeners forwarding to renderer (`checking-for-update`, `update-available`, `update-not-available`, `download-progress`, `update-downloaded`, `error`).
     - `win.webContents.once('did-finish-load')` triggers `autoUpdater.checkForUpdates()` in non-dev or test mode.

5. Schema import (line 105):
   - `const { initSchema } = require('./schema');`

6. Process Ready hook: `app.whenReady().then(...)` (lines 107-132):
   - Step 6.1 (line 109): calls `initSchema();` (runs table creation, seeding, package defaults, sync statuses).
   - Step 6.2 (lines 112-125): synchronously requires all 14 IPC modules (`auth`, `packages`, `clients`, `subscriptions`, `payments`, `bodyProgress`, `expenses`, `alerts`, `reports`, `backup`, `print`, `updater`, `shell`, `settings`).
   - Step 6.3 (line 127): calls `createWindow();`.
   - Step 6.4 (lines 129-131): registers `app.on('activate', ...)` to recreate window if `BrowserWindow.getAllWindows().length === 0`.

7. Application termination hook (lines 134-136):
   - `app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });`

Timers and Single-Instance Lock notes:
- `main.js` contains ZERO `setInterval` or `setTimeout` calls.
- `app.requestSingleInstanceLock()` is NOT called in baseline `main.js`.
- Automatic backup timers are started inside `ipc/backup.ipc.js` (see F9 and F11).

---

## F4
TODO

---

## F5
TODO

---

## F6
TODO

---

## F7
TODO

---

## F8
TODO

---

## F9
TODO

---

## F10
TODO

---

## F11
TODO

---

## F12
TODO

---

## F13
TODO

---

## F14
TODO

---

## F15
TODO

---

## F16
TODO

---

## F17
TODO
