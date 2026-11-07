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

## F4: Startup Pipeline Map, Call Sites, and Status Strings

### 1. The 9 Startup Pipeline Steps and Real Execution Order

The startup pipeline is split across `.baseline/electron/db.js` (runs at require-time) and `.baseline/electron/schema.js` (runs when `initSchema()` is called inside `app.whenReady()`).

Execution Order:
1. Legacy Status Normalization:
   - File: `.baseline/electron/db.js`
   - Function/Block: Inline `try/catch` blocks (lines 18-24)
   - Line range: L18-L24
   - Timing: Runs at `require('./db')` time
   - Order: Position 1
   - Logic: `UPDATE subscriptions SET status = 'expired' WHERE UPPER(status) = 'OVERDUE'` and `UPDATE clients SET status = 'expired' WHERE UPPER(status) = 'OVERDUE'`.

2. users_v2 Table Role Standardization Migration:
   - File: `.baseline/electron/db.js`
   - Function/Block: Inline `try/catch` block (lines 27-54)
   - Line range: L27-L54
   - Timing: Runs at `require('./db')` time
   - Order: Position 2
   - Logic: Checks `sqlite_master` for table `users`. If `sql` contains `'admin'`, executes transaction creating `users_v2` with `CHECK(role IN ('owner','reception'))`, copies users setting earliest `id` to `'owner'` and all others to `'reception'`, drops `users`, renames `users_v2` to `users`.

3. Single-Owner Rule Enforcement:
   - File: `.baseline/electron/db.js`
   - Function/Block: Inline `try/catch` block (lines 58-63)
   - Line range: L58-L63
   - Timing: Runs at `require('./db')` time
   - Order: Position 3
   - Logic: `UPDATE users SET role = 'owner' WHERE id = (SELECT id FROM users ORDER BY id ASC LIMIT 1)` and `UPDATE users SET role = 'reception' WHERE id != (SELECT id FROM users ORDER BY id ASC LIMIT 1)`.

4. ensureSchemaIntegrity Column Migration:
   - File: `.baseline/electron/db.js` and `.baseline/electron/schema.js`
   - Function/Block: `function ensureSchemaIntegrity(dbInstance)`
   - Line range: `db.js` L66-L106; called in `db.js` L106 and inside `initSchema()` in `schema.js` L308-L310
   - Timing: Runs at `require('./db')` time (Position 4) and re-runs inside `initSchema()` (Position 12)
   - Logic: Runs `ALTER TABLE ... ADD COLUMN` in `try/catch` for subscriptions (`is_frozen`, `freeze_date`, `status`, `price`, `paid_amount`, `remaining_amount`, `plan_id`, `duration_days`, `is_deferred`, `frozen_on`, `frozen_days`, `freeze_reason`, `freeze_mode`, `freeze_end_date`), clients (`remaining_debt`, `status`, `is_frozen`, `birth_date`, `created_at`, `is_pending_activation`, `start_date`, `end_date`, `freeze_reason`), and transactions (`subscription_id`).

5. VIEW plans Compatibility View:
   - File: `.baseline/electron/db.js` (L125-L131) and `.baseline/electron/schema.js` (L239-L244)
   - Function/Block: Inline SQL `CREATE VIEW IF NOT EXISTS plans`
   - Line range: `db.js` L125-L131; `schema.js` L239-L244
   - Timing: Runs at `require('./db')` time (Position 5) and re-runs inside `initSchema()` (Position 10)
   - Logic: `CREATE VIEW IF NOT EXISTS plans AS SELECT id, title as name, title, default_price as price, default_price, duration_days, is_active, created_at FROM packages`.

6. subscriptions_v2 Rebuild Migration (Drop NOT NULL on dates):
   - File: `.baseline/electron/db.js` (L133-L166) and `.baseline/electron/schema.js` (L246-L281)
   - Function/Block: Inline `PRAGMA table_info(subscriptions)` check and transaction
   - Line range: `db.js` L133-L166; `schema.js` L246-L281
   - Timing: Runs at `require('./db')` time (Position 6) and re-runs inside `initSchema()` (Position 11)
   - Logic: Inspects `start_date` column definition. If `notnull === 1`, creates `subscriptions_v2` without `NOT NULL` on `start_date`/`end_date`, copies all records, drops `subscriptions`, renames `subscriptions_v2` to `subscriptions`.

7. DDL and Initial Settings Seeding in initSchema:
   - File: `.baseline/electron/schema.js`
   - Function/Block: `function initSchema(dbInstance)`
   - Line range: `schema.js` L3-L151
   - Timing: Runs when `initSchema()` is called in `main.js` L109 (inside `app.whenReady()`)
   - Order: Position 7
   - Logic: Creates core tables (`users`, `packages`, `clients`, `subscriptions`, `payments`, `body_progress`, `expenses`, `alerts`, `transactions`, `settings`) and indexes; seeds WhatsApp templates and Telegram backup keys (`INSERT OR IGNORE`); removes legacy licensing keys (`DELETE FROM settings WHERE key IN (...)`).

8. Default Package Seeding:
   - File: `.baseline/electron/schema.js`
   - Function/Block: Inline check inside `initSchema()` (lines 297-306)
   - Line range: L297-L306
   - Timing: Runs inside `initSchema()`
   - Order: Position 8
   - Logic: `SELECT COUNT(*) AS count FROM packages`. If count === 0, inserts default packages in a transaction: `'1 Month'` (30 days, 200 EGP), `'3 Months'` (90 days, 500 EGP), `'Annual'` (365 days, 1500 EGP).

9. sanitizeClientCodes Migration:
   - File: `.baseline/electron/schema.js`
   - Function/Block: `function sanitizeClientCodes(dbInstance)` (lines 345-355) called at line 313
   - Line range: L313, L345-L355
   - Timing: Runs inside `initSchema()`
   - Order: Position 9
   - Logic: Queries clients where `client_code = '' OR client_code IS NULL`. For each row, generates formatted code `AG-####` (via `generateNextClientCode`) starting from highest existing integer + 1, ensuring unique client codes.

### 2. Every Call Site of syncAllSubscriptionStatuses

`syncAllSubscriptionStatuses(dbInstance)` is defined in `.baseline/electron/db.js` (lines 259-287) and exported via `module.exports.syncAllSubscriptionStatuses` (line 290).
Total call sites in baseline: exactly 18 call sites across 4 files:

In `electron/ipc/alerts.ipc.js` (4 call sites):
- Line 12: inside handler for `'alerts:getExpiringSoon'`
- Line 52: inside handler for `'alerts:getExpired'`
- Line 93: inside handler for `'alerts:getCounts'`
- Line 202: inside helper `getExpiringSoonInternal()`

In `electron/ipc/clients.ipc.js` (3 call sites):
- Line 156: inside handler for `'clients:getAll'`
- Line 318: inside handler for `'clients:getStats'`
- Line 384: inside handler for `'clients:getById'`

In `electron/ipc/reports.ipc.js` (1 call site):
- Line 77: inside handler for `'reports:getDashboardMetrics'`

In `electron/ipc/subscriptions.ipc.js` (10 call sites):
- Line 99: inside handler for `'subscriptions:create'`
- Line 119: inside handler for `'subscriptions:renew'`
- Line 208: inside handler for `'subscriptions:renew'` (post-renewal sync)
- Line 300: inside handler for `'subscriptions:freeze'`
- Line 341: inside handler for `'subscriptions:unfreeze'`
- Line 350: inside handler for `'subscriptions:checkIn'`
- Line 436: inside handler for `'checkin:create'`
- Line 445: inside handler for `'subscriptions:getHistory'`
- Line 701: inside handler for `'subscriptions:update'`
- Line 833: inside handler for `'subscriptions:delete'`

### 3. Exact Strings for Subscription Status and Freeze Mode

Subscription `status` values:
- `'active'`: Active subscription within valid date range.
- `'frozen'`: Subscription currently on freeze (timed or indefinite).
- `'expired'`: Subscription past its `end_date` (or normalized from legacy `'OVERDUE'`).

Subscription `freeze_mode` values:
- `'timed'`: Freeze with fixed requested end date (`freeze_end_date`); elapsed days capped to requested days upon unfreeze.
- `'indefinite'`: Freeze with open-ended duration; shifts `end_date` by actual days elapsed upon unfreeze.
- `NULL`: When subscription is not in frozen status.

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
