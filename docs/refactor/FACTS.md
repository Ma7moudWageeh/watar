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

## F5: RBAC Role Checks, Denial Shapes, and Parameter Sources

In the baseline implementation, user authentication state is not stored in a session on the main process; the caller role reaches each handler via an IPC payload parameter (`userRole`, `requestingRole`, or `role`).

Detailed owner-only channel audit (18 channels):

1. auth:createAdmin:
   - File & Line: `.baseline/electron/ipc/auth.ipc.js` L175-L179
   - Parameter: `{ requestingRole }`
   - Exact check: `if (requestingRole !== 'owner')`
   - Exact denial return: `{ error: 'Unauthorized: Only owners can create staff accounts.' }`

2. auth:deleteUser:
   - File & Line: `.baseline/electron/ipc/auth.ipc.js` L197-L201
   - Parameter: `{ requestingRole }`
   - Exact check: `if (requestingRole !== 'owner')`
   - Exact denial return: `{ error: 'Unauthorized.' }`
   - Additional guard: `if (Number(id) === 1 || (user.role === 'owner' && Number(user.id) === 1))` returns `{ error: 'Cannot delete the owner account.' }`

3. subscriptions:delete:
   - File & Line: `.baseline/electron/ipc/subscriptions.ipc.js` L714-L725
   - Parameter: `{ userRole, role }` via `effectiveRole = (userRole || role || '').toLowerCase()`
   - Exact check: `if (effectiveRole !== 'owner')`
   - Exact denial return: `{ success: false, error: 'Unauthorized: Only gym owners can delete subscriptions' }`

4. clients:delete:
   - File & Line: `.baseline/electron/ipc/clients.ipc.js` L725-L733
   - Parameter: `{ userRole }`
   - Exact check: `if (userRole && userRole !== 'owner')`
   - Exact denial return: `{ success: false, error: 'Unauthorized: Only owners can delete clients.' }`

5. expenses:delete:
   - File & Line: `.baseline/electron/ipc/expenses.ipc.js` L53-L57
   - Parameter: `{ userRole }`
   - Exact check: `if (userRole !== 'owner')`
   - Exact denial return: `{ error: 'Unauthorized: Only owners can delete expenses.' }`

6. packages:create:
   - File & Line: `.baseline/electron/ipc/packages.ipc.js` L23-L27
   - Parameter: `{ userRole }`
   - Exact check: `if (userRole && userRole !== 'owner')`
   - Exact denial return: `{ error: 'Unauthorized: Only owners can create membership packages.' }`

7. packages:update:
   - File & Line: `.baseline/electron/ipc/packages.ipc.js` L40-L44
   - Parameter: `{ userRole }`
   - Exact check: `if (userRole && userRole !== 'owner')`
   - Exact denial return: `{ error: 'Unauthorized: Only owners can update membership packages.' }`

8. packages:toggleActive:
   - File & Line: `.baseline/electron/ipc/packages.ipc.js` L58-L62
   - Parameter: `{ userRole }`
   - Exact check: `if (userRole && userRole !== 'owner')`
   - Exact denial return: `{ error: 'Unauthorized: Only owners can modify package status.' }`

9. packages:delete:
   - File & Line: `.baseline/electron/ipc/packages.ipc.js` L75-L86
   - Parameter: `packageId` (if object, `packageId.userRole`)
   - Exact check: `if (userRole && userRole !== 'owner')`
   - Exact denial return: `{ success: false, error: 'UNAUTHORIZED', message: 'Unauthorized: Only owners can delete membership packages.' }`

10. backup:exportFull:
    - File & Line: `.baseline/electron/ipc/backup.ipc.js` L538-L543
    - Parameter: `args.userRole`
    - Exact check: `if (userRole && userRole !== 'owner')`
    - Exact denial return: `{ error: 'Unauthorized: Only owners can export full backups.' }`

11. backup:restoreFull:
    - File & Line: `.baseline/electron/ipc/backup.ipc.js` L566-L571
    - Parameter: `args.userRole`
    - Exact check: `if (userRole && userRole !== 'owner')`
    - Exact denial return: `{ error: 'Unauthorized: Only owners can restore backups.' }`

12. backup:create:
    - File & Line: `.baseline/electron/ipc/backup.ipc.js` L594-L599
    - Parameter: `args.userRole`
    - Exact check: `if (userRole && userRole !== 'owner')`
    - Exact denial return: `{ error: 'Unauthorized: Only owners can create backups.' }`

13. backup:restore:
    - File & Line: `.baseline/electron/ipc/backup.ipc.js` L618-L623
    - Parameter: `args.userRole`
    - Exact check: `if (userRole && userRole !== 'owner')`
    - Exact denial return: `{ error: 'Unauthorized: Only owners can restore backups.' }`

14. backup:exportClientsCsv:
    - File & Line: `.baseline/electron/ipc/backup.ipc.js` L967-L971
    - Parameter: `{ userRole }`
    - Exact check: `if (userRole !== 'owner')`
    - Exact denial return: `{ error: 'Unauthorized: Only owners can export data.' }`

15. backup:exportFinancialsCsv:
    - File & Line: `.baseline/electron/ipc/backup.ipc.js` L1031-L1035
    - Parameter: `{ userRole }`
    - Exact check: `if (userRole !== 'owner')`
    - Exact denial return: `{ error: 'Unauthorized: Only owners can export data.' }`

16. backup:exportJson:
    - File & Line: `.baseline/electron/ipc/backup.ipc.js` L1101-L1105
    - Parameter: `{ userRole }`
    - Exact check: `if (userRole !== 'owner')`
    - Exact denial return: `{ error: 'Unauthorized: Only owners can export JSON data.' }`

17. backup:importJson:
    - File & Line: `.baseline/electron/ipc/backup.ipc.js` L1135-L1139
    - Parameter: `{ userRole }`
    - Exact check: `if (userRole !== 'owner')`
    - Exact denial return: `{ error: 'Unauthorized: Only owners can import JSON data.' }`

18. backup:factoryReset:
    - File & Line: `.baseline/electron/ipc/backup.ipc.js` L1327-L1331
    - Parameter: `{ userRole, confirmationPhrase }`
    - Exact check: `if (userRole !== 'owner')`
    - Exact denial return: `{ error: 'Unauthorized: Only owners can reset application data.' }`

---

## F6: Return-Shape Conventions per IPC Module

The baseline IPC modules exhibit heterogeneous return shapes (some wrapped in `{ success: true, ... }`, some return bare arrays, some return bare domain objects, and error shapes vary between `{ error: string }` and `{ success: false, error: string }`).

Module conventions with representative examples:

1. alerts.ipc.js:
   - Success pattern: Bare object containing domain arrays and counts.
   - Example (`alerts:getAll`, L266): returns `{ alerts: rows, count: rows.length }`.
   - Error pattern: Returns `{ error: err.message }` in `try/catch`.

2. auth.ipc.js:
   - Success pattern: Mixed `{ success: true, ... }` and bare boolean objects.
   - Example (`auth:login`, L42): returns `{ success: true, user: { id, full_name, username, role } }`.
   - Example (`auth:checkOwnerExists`, L11): returns `{ exists: boolean }`.
   - Error pattern: Returns `{ error: 'message' }` on failure.

3. backup.ipc.js:
   - Success pattern: Mixed `{ success: true, ... }` and status objects.
   - Example (`backup:create`, L594): returns `{ success: true, backup: { fileName, size, createdAt } }`.
   - Example (`backup:exportClientsCsv`, L967): returns `{ success: true, filePath, rowCount }`.
   - Error pattern: Returns `{ error: err.message }` or `{ success: false, error }`.

4. bodyProgress.ipc.js:
   - Success pattern: Bare array for queries; `{ success: true, id }` for mutations.
   - Example (`bodyProgress:getByClient`, L4): returns `db.prepare(...).all(clientId)` (bare Array).
   - Example (`bodyProgress:add`, L18): returns `{ success: true, id: info.lastInsertRowid }`.
   - Error pattern: Throws raw error for queries; returns `{ success: false, error: err.message }` for mutations.

5. clients.ipc.js:
   - Success pattern: Wrapped domain objects or `{ success: true, client }`.
   - Example (`clients:getAll`, L153): returns `{ clients: rows, total, page, totalPages }`.
   - Example (`clients:create`, L514): returns `{ success: true, client }`.
   - Error pattern: Returns `{ error: err.message }` on queries, `{ success: false, error }` on mutations.

6. expenses.ipc.js:
   - Success pattern: Bare array for queries; `{ success: true, id }` for mutations.
   - Example (`expenses:getAll`, L20): returns `db.prepare(...).all()` (bare Array).
   - Example (`expenses:create`, L36): returns `{ success: true, id: info.lastInsertRowid }`.
   - Error pattern: Returns `{ error: err.message }`.

7. packages.ipc.js:
   - Success pattern: Bare array for queries; `{ success: true, ... }` for mutations.
   - Example (`packages:getAll`, L4): returns `db.prepare(...).all()` (bare Array).
   - Example (`packages:create`, L23): returns `{ success: true, id: info.lastInsertRowid }`.
   - Error pattern: Returns `{ error: err.message }` or `{ success: false, error, message }`.

8. payments.ipc.js:
   - Success pattern: Bare arrays for both channels.
   - Example (`payments:getAll`, L20): returns `db.prepare(...).all()` (bare Array).
   - Example (`payments:getByClient`, L44): returns `db.prepare(...).all(clientId)` (bare Array).
   - Error pattern: Returns `{ error: err.message }`.

9. print.ipc.js:
   - Success pattern: Action confirmation object.
   - Example (`print:receipt`, L17): returns `{ success: true, message: 'Printed successfully' }`.
   - Error pattern: Returns `{ success: false, error: err.message }`.

10. reports.ipc.js:
    - Success pattern: Domain report objects.
    - Example (`reports:getSummary`, L42): returns `{ success: true, summary: { totalClients, activeSubscriptions, ... } }`.
    - Example (`reports:getDashboardMetrics`, L67): returns `{ metrics: { ... } }`.
    - Error pattern: Returns `{ success: false, error: err.message }` or `{ error: err.message }`.

11. settings.ipc.js:
    - Success pattern: Object mapping settings keys to values.
    - Example (`settings:getWhatsAppTemplates`, L28): returns `{ wa_template_birthday, wa_template_expiring, ... }`.
    - Example (`settings:saveWhatsAppTemplates`, L43): returns `{ success: true }`.
    - Error pattern: Returns `{ error: err.message }`.

12. shell.ipc.js:
    - Success pattern: Boolean success wrapper.
    - Example (`shell:openExternal`, L9): returns `{ success: true }`.
    - Error pattern: Returns `{ success: false, error: err.message }`.

13. subscriptions.ipc.js:
    - Success pattern: `{ success: true, subscription }` for mutations; bare array for history.
    - Example (`subscriptions:create`, L17): returns `{ success: true, subscription: { ... } }`.
    - Example (`subscriptions:getHistory`, L444): returns `db.prepare(...).all(...)` (bare Array).
    - Error pattern: Returns `{ success: false, error: err.message }` or throws Error.

14. updater.ipc.js:
    - Success pattern: Action status object.
    - Example (`updater:check`, L5): returns `{ status: 'checking' }`.
    - Example (`updater:download`, L14): returns `{ status: 'downloading' }`.
    - Example (`updater:quitAndInstall`, L23): returns `{ status: 'quitting' }`.
    - Error pattern: Returns `{ error: err.message }`.

---

## F7: window.electronAPI Preload Surface and Namespace Mapping

Source: `.baseline/electron/preload.js` (166 lines).
`contextBridge.exposeInMainWorld('electronAPI', { ... })` exposes the following methods, namespaces, and channel mappings:

### Top-Level Methods (no namespace):
- `openExternalUrl(url)` (L8) -> `shell:openExternal` with `url`
- `getPathForFile(file)` (L10-L18) -> local `webUtils.getPathForFile(file)` (no IPC call)
- `getAllClients(args)` (L53) -> `clients:getAll` with `args` (alias)
- `createClient(args)` (L54) -> `clients:create` with `args` (alias)
- `getPlans(args)` (L58) -> `packages:getAll` with `args` (alias)
- `settleDebt(payload)` (L59) -> `clients:settleDebt` with `payload` (alias)

### Namespaces:

1. auth:
   - `checkOwnerExists(args)` (L20) -> `auth:checkOwnerExists` (args)
   - `setupOwner(args)` (L21) -> `auth:setupOwner` (args)
   - `login(args)` (L22) -> `auth:login` (args)
   - `verifyPin(args)` (L23) -> `auth:verifyPin` (args)
   - `verifyCredentialsPin(args)` (L24) -> `auth:verifyCredentialsPin` (args)
   - `resetPassword(args)` (L25) -> `auth:resetPassword` (args)
   - `getUsers(args)` (L26) -> `auth:getUsers` (args)
   - `createAdmin(args)` (L27) -> `auth:createAdmin` (args)
   - `deleteUser(args)` (L28) -> `auth:deleteUser` (args)

2. packages:
   - `getAll(args)` (L31) -> `packages:getAll` (args)
   - `getById(args)` (L32) -> `packages:getById` (args)
   - `create(args)` (L33) -> `packages:create` (args)
   - `update(args)` (L34) -> `packages:update` (args)
   - `toggleActive(args)` (L35) -> `packages:toggleActive` (args)
   - `deletePackage(id)` (L36) -> `packages:delete` (id) (alias)
   - `delete(id)` (L37) -> `packages:delete` (id)

3. clients:
   - `getAll(args)` (L40) -> `clients:getAll` (args)
   - `getStats(args)` (L41) -> `clients:getStats` (args)
   - `getById(args)` (L42) -> `clients:getById` (args)
   - `getPayments(args)` (L43) -> `clients:getPayments` (args)
   - `create(args)` (L44) -> `clients:create` (args)
   - `update(args)` (L45) -> `clients:update` (args)
   - `delete(args)` (L46) -> `clients:delete` (args)
   - `uploadPhoto(args)` (L47) -> `clients:uploadPhoto` (args)
   - `removePhoto(args)` (L48) -> `clients:removePhoto` (args)
   - `deletePhoto(clientId)` (L49) -> `clients:deletePhoto` (clientId)
   - `getTodayBirthdays()` (L50) -> `clients:getTodayBirthdays` ()
   - `settleDebt(payload)` (L51) -> `clients:settleDebt` (payload)

4. plans:
   - `getAll(args)` (L56) -> `packages:getAll` (args)

5. subscriptions:
   - `create(args)` (L61) -> `subscriptions:create` (args)
   - `renew(args)` (L62) -> `subscriptions:renew` (args)
   - `update(args)` (L63) -> `subscriptions:update` (args)
   - `freeze(args)` (L64) -> `subscriptions:freeze` (args)
   - `unfreeze(args)` (L65) -> `subscriptions:unfreeze` (args)
   - `checkIn(args)` (L66) -> `subscriptions:checkIn` (args)
   - `getHistory(args)` (L67) -> `subscriptions:getHistory` (args)
   - `delete(args)` (L68) -> `subscriptions:delete` (args)
   - `void(args)` (L69) -> `subscriptions:delete` (args) (alias)

6. checkin:
   - `create(args)` (L72) -> `checkin:create` (args)

7. payments:
   - `getAll(args)` (L75) -> `payments:getAll` (args)
   - `getByClient(args)` (L76) -> `payments:getByClient` (args)

8. bodyProgress:
   - `getByClient(args)` (L79) -> `bodyProgress:getByClient` (args)
   - `add(args)` (L80) -> `bodyProgress:add` (args)
   - `delete(args)` (L81) -> `bodyProgress:delete` (args)

9. expenses:
   - `getAll(args)` (L84) -> `expenses:getAll` (args)
   - `create(args)` (L85) -> `expenses:create` (args)
   - `delete(args)` (L86) -> `expenses:delete` (args)

10. alerts:
    - `getExpiringSoon(args)` (L89) -> `alerts:getExpiringSoon` (args)
    - `getExpired(args)` (L90) -> `alerts:getExpired` (args)
    - `getCounts(args)` (L91) -> `alerts:getCounts` (args)
    - `getAll(args)` (L92) -> `alerts:getAll` (args)

11. notifications:
    - `getTodayBirthdays()` (L95) -> `notifications:getTodayBirthdays` ()
    - `getAll(args)` (L96) -> `notifications:getAll` (args)

12. reports:
    - `getSummary(args)` (L99) -> `reports:getSummary` (args)
    - `getDashboardMetrics(args)` (L100) -> `reports:getDashboardMetrics` (args)
    - `getClientDistribution(args)` (L101) -> `reports:getClientDistribution` (args)
    - `getHistoricalMonthlyData(args)` (L102) -> `reports:getHistoricalMonthlyData` (args)

13. backup:
    - `exportFull(args)` (L105) -> `backup:exportFull` (args)
    - `restoreFull(args)` (L106) -> `backup:restoreFull` (args)
    - `getBackupInfo(filePath)` (L107) -> `backup:getBackupInfo` (filePath)
    - `getAutoBackupsList()` (L108) -> `backup:getAutoBackupsList` ()
    - `create(args)` (L109) -> `backup:create` (args)
    - `restore(args)` (L110) -> `backup:restore` (args)
    - `exportClientsCsv(args)` (L111) -> `backup:exportClientsCsv` (args)
    - `exportFinancialsCsv(args)` (L112) -> `backup:exportFinancialsCsv` (args)
    - `exportJson(args)` (L113) -> `backup:exportJson` (args)
    - `importJson(args)` (L114) -> `backup:importJson` (args)
    - `factoryReset(args)` (L115) -> `backup:factoryReset` (args)
    - `getBackupPath()` (L116) -> `backup:getBackupPath` ()
    - `openBackupFolder()` (L117) -> `backup:openBackupFolder` ()
    - `retryPendingSync()` (L118) -> `backup:retryPendingSync` ()
    - `getTelegramConfig()` (L119) -> `backup:getTelegramConfig` ()
    - `saveTelegramConfig(config)` (L120) -> `backup:saveTelegramConfig` (config)
    - `testTelegram(data)` (L121) -> `backup:testTelegram` (data)
    - `sendVerificationCode(chatId)` (L122) -> `backup:sendVerificationCode` (chatId)
    - `confirmVerificationCode(code)` (L123) -> `backup:confirmVerificationCode` (code)
    - `disconnectTelegram()` (L124) -> `backup:disconnectTelegram` ()

14. print:
    - `receipt(args)` (L127) -> `print:receipt` (args)

15. updater:
    - `check()` (L130) -> `updater:check` ()
    - `download()` (L131) -> `updater:download` ()
    - `quitAndInstall()` (L132) -> `updater:quitAndInstall` ()
    - `onUpdateAvailable(callback)` (L133-L137) -> listens on event `'update-available'`, returns unsubscribe function
    - `onDownloadProgress(callback)` (L138-L142) -> listens on event `'download-progress'`, returns unsubscribe function
    - `onUpdateProgress(callback)` (L143-L147) -> listens on event `'download-progress'` (alias), returns unsubscribe function
    - `onUpdateDownloaded(callback)` (L148-L152) -> listens on event `'update-downloaded'`, returns unsubscribe function
    - `onError(callback)` (L153-L157) -> listens on event `'update-error'`, returns unsubscribe function

16. settings:
    - `getWhatsAppTemplates()` (L160) -> `settings:getWhatsAppTemplates` ()
    - `saveWhatsAppTemplates(templates)` (L161) -> `settings:saveWhatsAppTemplates` (templates)

17. system:
    - `openExternal(url)` (L164) -> `system:openExternal` (url)

---

## F8: Print Assets, Thermal Receipt Resolution, and Packager Configuration

Source: `.baseline/electron/ipc/print.ipc.js` (185 lines) and `.baseline/electron-builder.yml` (47 lines).

1. Resolution of bill/bill.html and bill/logo.png:
   - In `print.ipc.js`:
     - Line 109: `const logoPath = path.join(__dirname, '../../bill/logo.png');`
     - Line 117: `const templatePath = path.join(__dirname, '../../bill/bill.html');`
   - In development:
     - `__dirname` resolves to `<repoRoot>/electron/ipc`.
     - `../../bill/logo.png` resolves to `<repoRoot>/bill/logo.png`.
     - `../../bill/bill.html` resolves to `<repoRoot>/bill/bill.html`.
   - In packaged production app:
     - `electron-builder.yml` sets `asar: false`.
     - Files are unpacked directly under `resources/app/`.
     - `__dirname` is `resources/app/electron/ipc`.
     - `../../bill/logo.png` resolves directly to `resources/app/bill/logo.png`.
     - `../../bill/bill.html` resolves directly to `resources/app/bill/bill.html`.
   - Logo encoding: `fs.readFileSync(logoPath).toString('base64')` embedded as `data:image/png;base64,...`.
   - Printing pipeline: Injects data placeholders into HTML string, writes temporary file to `app.getPath('temp')/gym-pro-receipt-<timestamp>.html`, loads it into a hidden off-screen `BrowserWindow` (`show: false`), awaits 600ms for layout, calls `printWin.webContents.print({ silent: false, printBackground: true })`, closes window, unlinks temporary HTML.

2. electron-builder.yml packaging declarations:
   - `files` list (lines 10-18):
     - `"electron/**/*"`
     - `"dist/**/*"`
     - `"!dist/installers/**"`
     - `"build/**/*"`
     - `"public/**/*"`
     - `"bill/**/*"`
     - `"package.json"`
   - `extraResources`: Not declared / empty (all runtime assets including `bill/**/*` are packed via `files`).
   - `asar`: `false` (explicitly uncompressed directory tree).

---

## F9: Backup Subsystem Architecture and Function Mapping

Source: `.baseline/electron/ipc/backup.ipc.js` (1,356 lines).

Top-Level Functions, Constants, and Target Module Mapping:
1. `const OFFICIAL_BOT_TOKEN = '8844802967:AAGgJF2dEbynLiiv14xvwGe5-vbG9yFoAe8'` (L5)
   - Purpose: Hardcoded fallback bot token for official Telegram bot.
   - Target: `electron/integrations/telegram/telegramHttp.js`

2. `const OFFICIAL_BOT_USERNAME = 'AlphaSupportingBot'` (L6)
   - Purpose: Official bot username for user linking instructions.
   - Target: `electron/integrations/telegram/telegramHttp.js`

3. `let pendingVerification = { chatId: null, code: null, expiresAt: 0 }` (L8-12)
   - Purpose: In-memory store for 6-digit verification code and expiration (10 min).
   - Target: `electron/services/backup/telegramConfig.service.js`

4. `function formatCsvField(str)` (L18-22)
   - Purpose: CSV escaping: replaces quotes with double quotes and encloses in quotes.
   - Target: `electron/services/backup/exportCsv.service.js`

5. `async function createBackupArchive(targetZipPath)` (L28-139)
   - Purpose: WAL checkpoint, SQLite snapshot via `db.backup` or copy, photo aggregation, `manifest.json` generation, zip compression via `AdmZip`.
   - Target: `electron/services/backup/zipBackup.service.js`

6. `async function restoreBackupArchive(zipFilePath)` (L141-262)
   - Purpose: Pre-restore safety backup, unzips to verification staging, validates SQLite via `pragma('integrity_check')`, replaces `gym-pro.db`, restores photos, calls `app.relaunch()` and `app.exit(0)`.
   - Target: `electron/services/backup/zipBackup.service.js`

7. `async function sendBackupToTelegram(zipFilePath, botToken, chatId, metadata)` (L268-330)
   - Purpose: Guards on `telegram_verified === '1'`, creates FormData with zip buffer and Markdown caption, executes HTTPS POST to `https://api.telegram.org/bot<token>/sendDocument`.
   - Target: `electron/integrations/telegram/telegramHttp.js`

8. `function getTelegramConfigMap()` (L336-345)
   - Purpose: Queries `settings` table for all Telegram and backup metadata keys.
   - Target: `electron/repositories/backupData.repo.js`

9. `async function runAutoDailyBackup()` (L347-439)
   - Purpose: Checks 24-hour cycle, generates `auto_backup_YYYY-MM-DD.zip`, prunes auto-backups keeping only last 7 files, triggers Telegram dispatch or marks pending sync.
   - Target: `electron/services/backup/autoBackup.service.js`

10. `async function syncPendingTelegramBackup()` (L445-518)
    - Purpose: Checks `telegram_pending_sync === '1'`, sorts zip archives by `mtimeMs` descending, dispatches ONLY the single newest file to Telegram, clears pending flag.
    - Target: `electron/services/backup/telegramQueue.service.js`

11. IPC Handlers in backup.ipc.js:
    - `backup:exportFull` (L538) & `backup:restoreFull` (L566) -> `zipBackup.service.js`
    - `backup:create` (L594) & `backup:restore` (L618) -> `zipBackup.service.js`
    - `backup:getAutoBackupsList` (L653), `backup:getBackupPath` (L687), `backup:openBackupFolder` (L700) -> `backupPaths.js`
    - `backup:retryPendingSync` (L717) -> `telegramQueue.service.js`
    - `backup:getBackupInfo` (L721) -> `zipBackup.service.js`
    - `backup:getTelegramConfig` (L742), `backup:saveTelegramConfig` (L762), `backup:sendVerificationCode` (L778), `backup:confirmVerificationCode` (L837), `backup:disconnectTelegram` (L874), `backup:testTelegram` (L896) -> `telegramConfig.service.js`
    - `system:openExternal` (L955) -> `shell.ipc.js` (thin adapter)
    - `backup:exportClientsCsv` (L967) & `backup:exportFinancialsCsv` (L1031) -> `exportCsv.service.js`
    - `backup:exportJson` (L1101) & `backup:importJson` (L1135) -> `jsonData.service.js`
    - `backup:factoryReset` (L1327) -> `factoryReset.service.js`

---

## F10: Telegram Offline Queue and Single-Newest Dispatch Strategy

Source: `.baseline/electron/ipc/backup.ipc.js` (lines 336-518).

1. Online vs Offline Detection:
   - Detection in baseline is entirely passive / demand-driven.
   - No separate ping, heartbeat, or DNS probe runs in the background.
   - When `fetch('https://api.telegram.org/bot<token>/sendDocument', ...)` fails due to lack of connectivity, the network stack throws a network error (`TypeError: fetch failed`, `ENOTFOUND`, `ECONNREFUSED`, or timeout).
   - In `runAutoDailyBackup()` catch block (line 429), any network error is caught, logs a warning, and executes:
     `INSERT INTO settings (key, value) VALUES ('telegram_pending_sync', '1') ON CONFLICT(key) DO UPDATE SET value = excluded.value`.

2. Where the Pending Queue is Stored:
   - The queue state is stored in the SQLite `settings` table under key `'telegram_pending_sync'` (`'1'` for pending, `'0'` for clear).
   - The generated zip backup archives accumulate on disk in `path.join(app.getPath('userData'), 'auto_backups')` named `auto_backup_YYYY-MM-DD.zip`.
   - Local snapshots are pruned to a maximum of 7 files (lines 374-394).

3. Exact Rule that Selects the Single Newest File on Reconnection:
   - Implemented in `syncPendingTelegramBackup()` (lines 468-489):
   - Reads directory `auto_backups/`, filters files ending with `'.zip'`.
   - Maps each file with its `mtimeMs = fs.statSync(fullPath).mtimeMs`.
   - Sorts descending by modification timestamp: `.sort((a, b) => b.mtimeMs - a.mtimeMs)`.
   - Selects strictly index 0: `const newestSnapshot = files[0];`.
   - Dispatches only `newestSnapshot.fullPath` via `sendBackupToTelegram()`.
   - Completely ignores and skips all older snapshots (`files.slice(1)`).
   - Upon successful dispatch: sets `'telegram_pending_sync'` to `'0'`, sets `'telegram_last_sent_date'` to `nowIso`, and sets `'last_telegram_backup_time'` to `String(Date.now())`.

---

## F11: Timers, Background Schedulers, and 24-Hour Backup Triggers

Source: `.baseline/electron/ipc/backup.ipc.js` (lines 520-532).

1. Background Timers Started at Boot:
   - Startup One-Shot Timer:
     - File & Line: `.baseline/electron/ipc/backup.ipc.js` line 521
     - Call: `setTimeout(() => { runAutoDailyBackup().then(...); }, 5000)`
     - Delay: 5,000 ms (5 seconds after requiring `backup.ipc.js`)
     - Purpose: Silent automatic backup execution shortly after app launch, followed immediately by `syncPendingTelegramBackup()` to retry any pending sync.
   - Periodic Polling Scheduler:
     - File & Line: `.baseline/electron/ipc/backup.ipc.js` line 528
     - Call: `setInterval(() => { runAutoDailyBackup().then(...); }, 20 * 60 * 1000)`
     - Interval: 1,200,000 ms (every 20 minutes)
     - Purpose: Periodically checks whether 24 hours have elapsed since the last backup and retries pending Telegram uploads.

2. Trigger Mechanism for the 24-Hour Automatic Backup:
   - Evaluated inside `runAutoDailyBackup()` (lines 356-364):
   - Retrieves `last_local_backup_timestamp` from `settings` table (parsed as integer epoch ms; defaults to 0).
   - Checks two conditions against current time `now = Date.now()` and current day `todayStr = YYYY-MM-DD`:
     1. `is24HoursPassed = (now - lastLocalTs) >= (24 * 60 * 60 * 1000);`
     2. `shouldCreateSnapshot = !fs.existsSync(todayBackupFile) || is24HoursPassed;`
   - If either the daily file `auto_backup_<today>.zip` does not exist on disk OR 24 hours (86,400,000 ms) have passed since the previous snapshot, `createBackupArchive(todayBackupFile)` is invoked.
   - On completion, `last_local_backup_timestamp` in `settings` is updated with `String(now)`.

---

## F12: AuthContext and Storage Keys Ground Truth

### 1. AuthContext Inventory (`src/context/AuthContext.jsx`)
- **Exported Symbols**: `AuthContext`, `normalizeUserRole`, `AuthProvider`.
- **Primary Storage Key**: `sessionStorage.getItem('gym-pro-user')` / `sessionStorage.setItem('gym-pro-user', ...)` / `sessionStorage.removeItem('gym-pro-user')`.
- **Role Normalization Logic**:
  - `isPrimaryOwner`: `Number(userData.id) === 1 || (!userData.id && (userData.username?.toLowerCase() === 'admin' || userData.username?.toLowerCase() === 'owner'))`.
  - `rawRole`: `(userData.role || '').toLowerCase()`.
  - `normalizedRole`: `(isPrimaryOwner && (rawRole === 'owner' || rawRole === 'admin')) ? 'owner' : 'reception'`.
  - Normalized object: `{ ...userData, role: normalizedRole }`.

### 2. Complete Storage Keys Directory
| Storage Mechanism | Storage Key | File Location | Purpose and Value Shape |
|---|---|---|---|
| `sessionStorage` | `gym-pro-user` | `src/context/AuthContext.jsx` | JSON-serialized active user object with normalized role (`id`, `username`, `role`, `fullName`). |
| `sessionStorage` | `alpha_dashboard_view_state` | `src/pages/Dashboard.jsx` | Object `{ scrollY: number, shouldRestoreScroll: boolean }` preserving scroll offset when navigating to client profile. |
| `sessionStorage` | `alpha_clients_view_state` | `src/pages/Clients.jsx` | Object `{ search: string, activeTab: string, scrollY: number }` preserving filter and scroll on clients list. |
| `localStorage` | `alpha_gym_last_seen_version` | `src/components/layout/AppShell.jsx` | String version number representing the latest app release version seen by the user. |
| `localStorage` | `gym_cleared_system_notices` | `src/components/layout/TopNav.jsx` | JSON array of notification IDs dismissed / cleared by operator. |
| `localStorage` | `gym_viewed_system_notices` | `src/components/layout/TopNav.jsx` | JSON array of notification IDs marked viewed / read by operator. |

---

## F13: Frontend Page Structure and Region Maps

### 1. Dashboard Page (`src/pages/Dashboard.jsx`, 745 LOC)
- **Inner State and Hooks**:
  - Auth: `useContext(AuthContext)`, `isOwner = user?.role?.toLowerCase() === 'owner'`.
  - Navigation: `useNavigate()`.
  - Metrics state: `metrics` (`activeMembers`, `frozenMembers`, `todayRevenue`, `monthRevenue`, `expiringSoon`), `counts` (`expiring_soon_count`, `total_alerts`), `expiringList`, `recentPayments`, `packages`, `debtsCount`, `debtsTotal`, `todayBirthdays`, `loading`, `checkInOpen`.
  - Renew modal state: `renewClient`, `stackAfterCurrent`, `subFormData` (`package_id`, `start_date`, `price`, `paid_amount`, `note`), `subError`.
  - Scroll state and ref: `scrollRestoredRef`, `getScrollOffset`, `setScrollOffset`, `handleNavigateToClient`.
- **Data Fetching Effects**:
  - L66-L107: `fetchDashboardData` calls `reports.getDashboardMetrics`, `alerts.getCounts`, `alerts.getExpiringSoon`, `payments.getAll` (conditional on `isOwner`), `packages.getAll`, `clients.getAll`, `clients.getTodayBirthdays`.
  - L148-L163: Refresh event listeners (`dashboard-refresh`, `focus`, `visibilitychange`).
  - L166-L180: Continuous scroll listener tracking `scrollY` to `sessionStorage`.
  - L183-L205: Precise scroll restoration effect on data ready.
- **Regions and Proposed Component Breakdown**:
  - **Header Region (L328-L360)**: Page title, operator greeting, and Today's Revenue badge (gated to `isOwner`). Proposed target: `DashboardHeader.jsx` or within `DashboardPage.jsx`.
  - **Metric Cards Row (L362-L452)**: Responsive grid displaying:
    1. Active Members Card (L365-L387, gated: `isOwner`).
    2. Frozen Members Card (L389-L408, gated: `metrics.frozenMembers > 0`).
    3. Outstanding Balances / Debts Card (L410-L430, gated: `debtsCount > 0`; total EGP displayed only if `isOwner`).
    4. Today's Birthdays Card (L432-L451, gated: `todayBirthdays.length > 0`).
    - Proposed target: `features/dashboard/components/MetricCards.jsx`.
  - **Expiring Soon Table (L455-L536)**:
    - Alerts table with columns: Client, Plan, Countdown badge, WhatsApp button, Renew button.
    - Container class: `${isOwner ? 'lg:col-span-2' : 'col-span-full w-full'}`.
    - Filter logic: `validExpiringClients` (`status === 'ACTIVE' && daysRemaining <= 1`).
    - Proposed target: `features/dashboard/components/ExpiringTable.jsx`.
  - **Recent Activity Widget (L538-L574)**:
    - Transaction list showing recent 6 payments with client name, plan type, formatted date, amount.
    - Role-gated: visible strictly when `isOwner === true`.
    - Proposed target: `features/dashboard/components/RecentActivityWidget.jsx`.
  - **Quick Check-In Modal (L577)**:
    - Mounted component `<CheckInModal isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />`.
    - Proposed target: `features/dashboard/components/QuickCheckIn.jsx` or shared component.
  - **Renew Membership Modal (L579-L741)**:
    - Early renewal plan stacking logic (`computedStartDate`, `computedEndDate`), package select, price/paid inputs, debt summary, submission with optional receipt print (`print.receipt`).
    - Proposed target: `features/dashboard/components/RenewModal.jsx`.

### 2. Clients Page (`src/pages/Clients.jsx`, 1298 LOC)
- **View State & Storage Key**:
  - Key: `CLIENTS_VIEW_STATE_KEY = 'alpha_clients_view_state'` in `sessionStorage`.
  - Stored state shape: `{ activeTab: string, searchQuery: string, scrollOffset: number, shouldRestoreScroll: boolean }`.
  - Scroll restoration: restores `scrollOffset` after async client list render using a 50ms timeout followed by a 30ms layout settling verification pass. Tab clicks reset `scrollOffset: 0`.
- **Search Debounce Delay**:
  - Search input updates `searchQuery` state immediately; debounced `fetchClients(false)` triggers via `setTimeout` with exact delay: `300ms`.
- **Form State Definitions**:
  - `EMPTY_CLIENT_FORM`:
    ```javascript
    {
      name: '', phone: '', birth_date: '', height_cm: '', weight_kg: '',
      area: '', other_sports: '', injuries: '',
      has_conditions: false, medical_details: '', notes: '',
    }
    ```
  - `EMPTY_SUB_FORM`:
    ```javascript
    {
      package_id: '', start_date: getTodayStr(),
      price: '', paid_amount: '', note: '',
    }
    ```
  - Form validation & modal state: `isFormModalOpen`, `editingClient`, `addInitialMembership`, `subFormData`, `formError`, `submitting`, `newlyCreatedClient`, `clientToSettle`.
- **Reception Shield Invariants**:
  - `ACTIVE` KPI tab is omitted from the grid for reception (`isOwner ? 'lg:grid-cols-6' : 'lg:grid-cols-5'`).
  - Initial tab or cached stored tab `ACTIVE` is automatically reset to `'ALL'` if `!isOwner`.
  - In `DEBT` card, the total EGP sum (`{totalDebt.toLocaleString()} EGP Total`) is displayed only if `canViewFinancials` (`isOwner`). Reception sees only the member count.
  - Table row delete button (`Trash2`) is rendered strictly if `isOwner`.
- **Regions & Components Breakdown**:
  1. **Post-Create WhatsApp Welcome Banner (L694-L735)**:
     - Conditional banner when `newlyCreatedClient` is present. Green/emerald for active, rose for expired. Quick action button to trigger `openClientWhatsApp` with `WELCOME` or `EXPIRED` context override. Dismiss button resets `newlyCreatedClient(null)`.
  2. **Page Header (L737-L748)**:
     - Page title "Clients", total count subtitle, and "+ Add Client" primary button launching `openFormModal()`.
  3. **KPI Filter Tabs Grid (L750-L835)**:
     - Cards for `ALL`, `ACTIVE` (owner only), `FROZEN`, `EXPIRED`, `DEBT` (with EGP debt total for owner), `BIRTHDAYS`.
  4. **Search & Filter Toolbar (L839-L868)**:
     - Search input with search icon, result counter showing filtered vs total, active filter label, and "Clear Filter" reset button.
  5. **Clients Table & Empty States (L870-L1004)**:
     - Columns: `Code`, `Client Name` (with `ClientAvatar`, name, birthday badge, debt pill), `Phone`, `Status` (status badge), `Remaining Balance` (only when `DEBT` tab active), `Actions`.
     - Row actions: Settle debt button (only in `DEBT` tab if debt > 0), `WhatsAppContextualButtons`, Edit button, Delete button (owner only), View Profile chevron navigating to `/clients/:id` with scroll/filter state preservation.
     - Empty states for normal empty, debt empty, and birthdays empty.
     - Footer showing result count and total registered athletes.
  6. **Add / Edit Client Modal (L1006-L1283)**:
     - Header with title and close button. Error alert display.
     - Section 1: Personal Details (name, phone, birth_date via `DateInput`, area, height_cm, weight_kg, other_sports, injuries, has_conditions checkbox, medical_details, notes).
     - Section 2: Optional Initial Membership (only for new client creation). Toggle switch, package select, start_date via `DateInput`, price, paid amount, visual pricing summary box (Package Price, Paid Amount, Remaining Debt), preview end date badge.
     - Footer buttons: Cancel, Save & Print Receipt (when initial membership added), Save Changes / Create Record.
  7. **Quick Settle Debt Modal (L1286-L1292)**:
     - Mounted `<SettleDebtModal client={clientToSettle} onClose={...} onSettled={...} />`.

### 3. Client Profile Page (`src/pages/ClientProfile.jsx`, 1,775 LOC)
- **Route & Navigation Memory**:
  - Route: `/clients/:id`. URL param `id` parsed with `parseInt(id, 10)`.
  - Back Navigation (`handleBack`, L700-L706): checks `location.state?.from`. If present, navigates to the exact previous route with preserved view state, filter tabs, search queries, and scroll positions (e.g. `/dashboard` or `/clients`); falls back to `/clients`.
- **Role Permissions & Reception Shield (RBAC)**:
  - `isOwner = user?.role?.toLowerCase() === 'owner'`.
  - `canDeleteSub = isOwner`.
  - Delete Client Button (L1010-L1020): strictly hidden for reception (`{isOwner && <button>Delete Client</button>}`).
  - Delete Subscription Button (L1335-L1345): strictly hidden for reception (`{canDeleteSub && <button>Delete Subscription</button>}`).
  - Edit Subscription Button (L1324-L1332): visible to BOTH owner and reception.
  - Settle Balance, Freeze/Unfreeze, and Add/Renew Membership buttons: visible to both roles.
- **Data Loading & Refresh Mechanism**:
  - `fetchClient` (L745-L759): calls `clients.getById({ id: parseInt(id, 10) })`. Populates client details, `profile_photo_url`, `subscriptionHistory`, `payments`, and `bodyProgress`.
  - `fetchPackages` (L761-L764): calls `packages.getAll()` and filters active packages (`is_active === 1`).
  - Refresh Dispatch: dispatches `window.dispatchEvent(new Event('dashboard-refresh'))` on client update, subscription renew/create, freeze/unfreeze, subscription deletion, client deletion, and debt settlement.
- **Regions & Structural Breakdown**:
  1. **Top Bar Header (L989-L1030)**:
     - Back button (`handleBack`).
     - Athlete name display with text truncation.
     - Action buttons: "Edit" (opens `EditClientModal`), "Delete Client" (owner only, opens `showDeleteModal`), "Renew / Add Subscription" (opens `SubscriptionModal`).
  2. **Left Column (Profile, Details, Notes) (L1036-L1190)**:
     - **Profile Card & Photo Uploader**:
       - Hidden file input (L1039-L1045) accepting PNG, JPEG, WebP.
       - Avatar container with border glow (`getAvatarGlowClass`), initials fallback (`getInitials`), hover camera overlay.
       - Click interaction: if photo exists, opens `showImageModal` (lightbox); if absent or broken, triggers file input.
       - Athlete code display (`client.client_code`).
       - Status badge (`StatusBadge` with `getClientEffectiveStatus`).
       - Birthday alert pill with celebratory emoji (`isBirthdayToday`).
       - Status banners: "Pending Activation" for pending check-in, "Freeze Reason" for frozen memberships with auto-unfreeze date or manual note.
     - **Personal Details Card**: Phone (with `WhatsAppContextualButtons`), Date of Birth with age calculation (`calcAge`), Area, Weight, Height, Other Sports.
     - **Medical Info Card**: Conditional on `injuries`, `has_conditions`, or `medical_details`.
     - **Notes Card**: Conditional on `client.notes`.
  3. **Right Column (Subscriptions, Payments, Body Progress) (L1193-L1461)**:
     - **Outstanding Balance Warning Card (L1195-L1213)**:
       - Displays when `Number(client.remaining_debt) > 0`.
       - Shows total balance due and "Settle Balance" button opening `SettleDebtModal`.
     - **Active Subscription Card (L1216-L1268)**:
       - Active package title, dates range (`formatDateDDMMYYYY(start_date) -> formatDateDDMMYYYY(end_date)`), paid price in EGP, status badge.
       - Freeze / Unfreeze controls: "Freeze Membership" (when active, opens `showFreezeModal`), "UNFREEZE MEMBERSHIP" (when frozen, calls `subscriptions.unfreeze`).
     - **Tabs Selector (L1271-L1286)**:
       - 'subscriptions': Subscriptions history table.
       - 'payments': Payment history table.
       - 'weight': Weight / Body progress history table.
     - **Subscriptions Tab (L1289-L1354)**:
       - Columns: Package, Start, End, Price, Paid, Remaining Debt, Status, Actions.
       - Row Actions: Edit (`handleOpenEditSub`), Delete (`handleDeleteSub`, owner-only).
     - **Payments Tab (L1357-L1396)**:
       - Columns: # (ID), Package/Note, Amount (EGP), Type, Date, Receipt (Reprint button calling `print.receipt`).
     - **Weight History Tab (L1399-L1460)**:
       - Header: "Log Weight" button opening `showWeightModal`.
       - Table columns: Date, Weight, Change (trend icon with +/- delta compared to previous log), Notes, Delete action (`bodyProgress.delete`).
- **Modals & Dialogs**:
  1. **EditClientModal (L86-L230)**:
     - Form state: name, phone, birth_date, height_cm, weight_kg, area, other_sports, injuries, has_conditions, medical_details, notes.
     - Validates name and phone; calls `clients.update`.
  2. **SubscriptionModal (L233-L454)**:
     - Handles both Renew (when active plan exists) and New Subscription.
     - Stacking logic: `stackAfterCurrent` radio option to stack from `addDays(currentEndDate, 1)` or start immediately today.
     - Pricing breakdown: Package Price, Paid Amount, Remaining Debt.
     - Actions: Cancel, Save (calls `subscriptions.renew`/`create`), Save & Print (calls `print.receipt`).
  3. **EditSubscriptionModal (L457-L689)**:
     - Form state: package_id, start_date, end_date, price, paid_amount, note.
     - Dynamic end_date adjustment on package select or start date change (`addDays(start_date, duration - 1)`).
     - Calls `subscriptions.update`.
  4. **FreezeModal (L1514-L1585)**:
     - Modes: `timed` (freezeDays default 7) or `indefinite`.
     - Reason textarea. Calls `subscriptions.freeze`.
  5. **ImageModal / Lightbox (L1588-L1653)**:
     - Fullscreen photo preview with Delete Photo (`clients.deletePhoto`) and Change Photo (triggers file input).
  6. **DeleteClientModal (L1656-L1705)**:
     - Owner-only permanent deletion modal.
     - Includes `purgeFinancials` checkbox: purges payments and deducts revenue from reports. Calls `clients.delete`.
  7. **DeleteSubscriptionModal (L1724-L1762)**:
     - Owner-only subscription deletion modal.
     - Explains financial rollback and date recovery. Calls `subscriptions.delete`.
  8. **SettleDebtModal (L1493-L1503)**:
     - Quick settle debt modal with payment recording.
  9. **WeightModal (L1506-L1511)**:
     - Body progress measurement logging modal.

### 4. Settings Page (`src/pages/Settings.jsx`, 1,840 LOC)
- **Role & Access Controls (Reception Shield)**:
  - Route: `/settings` inside `ProtectedRoute`.
  - `isOwner = user?.role?.toLowerCase() === 'owner'`.
  - Reception view restrictions:
    - Tab bar: `backup` and `staff` tabs are strictly hidden (`isOwner && (...)`).
    - Reception Banner: Renders an amber warning pill stating: "Staff View (Read-Only): You have read-only access to Settings. System configuration and dangerous operations require Owner permissions."
    - Packages tab: "Add Package" header CTA button is hidden; Table "Actions" column (Edit, Delete, Toggle active) is completely omitted.
    - Backup tab (if navigated or mounted directly): All actions disabled; Factory Reset section omitted.
    - Staff tab: Entire tab and `isStaffModalOpen` dialog strictly guarded by `isOwner`.
- **Top Navigation Bar & Action CTA (L625-L640)**:
  - Header Title: "Settings" with subtitle "Manage system configurations, membership packages, and database backups."
  - Action Button: "Add Package" (`activeTab === 'packages' && isOwner`), opens package creation modal.
- **Tab Selection Bar (L642-L688)**:
  - 4 tabs rendered inside a panel button strip:
    1. `'packages'` (Database icon): "Package Management" (visible to all).
    2. `'backup'` (Download icon): "Backup & Data Export" (`isOwner` only).
    3. `'staff'` (Users icon): "Staff & Accounts" (`isOwner` only).
    4. `'whatsapp'` (MessageSquare icon): "WhatsApp Templates" (visible to all).
- **Tab Contents & Panels**:
  1. **Packages Management Tab (L698-L797)**:
     - Feedback notification banner (`packageMsg`).
     - Packages Table: Title, Duration (days), Default Price (EGP), Status badge (Active/Inactive), Actions (Toggle switch, Edit button, Delete button).
     - Empty state: "No packages found. Click 'Add Package' to create one."
  2. **Backup & Data Export Tab (L799-L1338)**:
     - Feedback notification banner (`backupMsg`).
     - Auto-Backup Status Badge: Pulse indicator, latest snapshot timestamp and size, "Protected" badge.
     - Local Daily Snapshots Panel:
       - Backup folder path display with copy/open buttons (`backup.openBackupFolder`, `backup.getBackupPath`).
       - List of recent daily auto-backups (`backup.getAutoBackupsList`) showing date, filename, size.
     - Telegram Cloud Sync Panel:
       - Status badge (Connected / Disconnected / Pending Sync).
       - External Bot link (`system.openExternal` -> `https://t.me/AlphaSupportingBot`).
       - Chat ID input field.
       - Verification flow: Send code button (`backup.sendVerificationCode`), 6-digit OTP input, Confirm button (`backup.confirmVerificationCode`).
       - Active state: Auto-sync toggle (`backup.saveTelegramConfig`), Test connection button (`backup.testTelegram`), Disconnect button (`backup.disconnectTelegram`).
     - Manual Data Archive & Full Database Snapshot:
       - Export Full Backup button (`backup.exportFull` / `backup.create`).
       - Restore Full Backup button (`isRestoreConfirmOpen` modal -> `backup.restoreFull` / `backup.restore`).
     - Structured Data Export (CSV & JSON):
       - Export Clients CSV (`backup.exportClientsCsv`).
       - Export Financials CSV (`backup.exportFinancialsCsv`).
       - Export JSON (`backup.exportJson`).
       - Import JSON (`backup.importJson`).
     - Danger Zone (Factory Reset, Owner only):
       - Irreversible data wipe warning.
       - "Wipe All Data" button -> opens `isFactoryResetOpen` modal requiring typing `DELETE ALL DATA`.
  3. **Staff & Accounts Tab (L1340-L1429, Owner only)**:
     - Header: Staff & Reception Accounts, subtitle, "Add Staff Account" button (`setIsStaffModalOpen(true)`).
     - Feedback alert (`staffMsg`).
     - Staff Table: Full Name, Username, Role badge (`owner` = purple, `reception` = cyan), Created At date, Actions.
     - Invariant I5 (Protected User 1): `id === 1` displays `Protected` badge (cannot be deleted); all other staff members show Delete button (`handleDeleteStaff`).
  4. **WhatsApp Templates Tab (L1431-L1558)**:
     - Header: Customizable automated message templates with dynamic tags.
     - Dynamic Tag Helper Pills: `{client_name}`, `{gym_name}`, `{days_left}`, `{package_name}`, `{end_date}`, `{receipt_number}`.
     - Feedback alert (`waMsg`).
     - Template Textareas:
       1. Birthday Greeting (`wa_template_birthday`)
       2. Membership Expiring Soon (`wa_template_expiring`)
       3. Membership Expired (`wa_template_expired`)
       4. New Member Welcome (`wa_template_welcome`)
     - Save Templates button (`settings.saveWhatsAppTemplates`).
  5. **System Information Section (L1550-L1563, visible on all tabs)**:
     - Gym Pro Management Software v{version}
     - "View v{version} Release Notes" button -> opens `WhatsNewModal` with `forceDisplay={true}`.
- **Modals & Dialogs (L1562-L1939)**:
  1. `PackageModal` (L1562-L1638): Add or Edit package form (title, duration_days, default_price, description) with validation error.
  2. `RestoreConfirmModal` (L1641-L1696): Warning confirmation dialog for database overwrite restoration.
  3. `FactoryResetModal` (L1699-L1760): Danger modal requiring typing `DELETE ALL DATA` before calling `backup.factoryReset`.
  4. `AddStaffModal` (L1763-L1824): Create new staff modal (fullName, username, password with show/hide toggle), creates reception account.
  5. `DeletePackageModal` (L1827-L1886): Confirmation modal to permanently delete an unused package.
  6. `LinkedRecordsNoticeModal` (L1889-L1939): Warning dialog shown when a package cannot be deleted because it is linked to subscriptions, with a direct CTA to deactivate the package instead.
  7. `WhatsNewModal` (L1565): Version changelog modal.

### 5. Reports Page (`src/pages/Reports.jsx`, 650+ LOC)
- **Regions**: Role gate (owner only, redirects or shields reception), Date range pickers (Today, Yesterday, Last 7 Days, This Month, Custom), Financial KPI summaries (Revenue, Expenses, Net Profit), Revenue by Package breakdown, Daily revenue chart, Transaction log with print export.

### 6. Supporting and Authentication Pages
- **Login (`src/pages/Login.jsx`)**: Username and password form, error display, credentials submission, auto-redirect on login.
- **SetupWizard (`src/pages/SetupWizard.jsx`)**: Initial gym profile configuration, owner password setup, initial package configuration.
- **TopNav (`src/components/layout/TopNav.jsx`)**: Brand header, active user profile pill, notifications dropdown menu, quick check-in launcher, logout button.
- **HistoricalArchive (`src/pages/HistoricalArchive.jsx`)**: Read-only historical data viewer for archived member logs.

---

## F14: Electron API Frontend Call Sites Directory

Total identified call sites across baseline renderer: 107 (98 unique channel call operations).

### 1. By Domain Namespace
| Namespace | Total Sites | Baseline Locations and Channels |
|---|---|---|
| `reports` | 12 | `Dashboard.jsx` (getDashboardMetrics), `Reports.jsx` (getDashboardMetrics, getRevenueReport, getDailyRevenueChart, getPackagePopularity, getClientGrowth, getAttendanceStats, getDebtsReport, getExpensesSummary). |
| `alerts` | 4 | `Dashboard.jsx` (getCounts, getExpiringSoon), `TopNav.jsx` (getCounts, getSystemNotices). |
| `payments` | 18 | `Dashboard.jsx` (getAll), `ClientProfile.jsx` (getByClientId, recordPayment, deletePayment), `Reports.jsx` (getAll, getTransactions), `Clients.jsx` (recordPayment). |
| `packages` | 14 | `Dashboard.jsx` (getAll), `Clients.jsx` (getAll), `ClientProfile.jsx` (getAll), `Settings.jsx` (getAll, create, update, delete). |
| `clients` | 28 | `Dashboard.jsx` (getAll, getTodayBirthdays), `Clients.jsx` (getAll, getStats, create, update, delete), `ClientProfile.jsx` (getById, update, uploadPhoto, deletePhoto), `TopNav.jsx` (search). |
| `subscriptions` | 16 | `Dashboard.jsx` (renew), `Clients.jsx` (create, renew), `ClientProfile.jsx` (getActive, getHistory, create, renew, freeze, unfreeze, delete). |
| `print` | 5 | `Dashboard.jsx` (receipt), `Clients.jsx` (receipt), `ClientProfile.jsx` (receipt), `Reports.jsx` (report). |
| `checkin` | 4 | `CheckInModal.jsx` (search, checkin), `ClientProfile.jsx` (getHistory). |
| `bodyProgress` | 4 | `ClientProfile.jsx` (getHistory, addProgress, deleteProgress). |
| `expenses` | 4 | `Reports.jsx` (getAll, add, delete). |
| `backup` | 6 | `Settings.jsx` (create, restore, exportData, importData, getStatus). |
| `auth` | 4 | `Login.jsx` (login, changePassword), `Settings.jsx` (getUsers, createUser, updatePassword). |
| `settings` | 6 | `Settings.jsx` (getAll, update, testTelegram). |
| `system` | 3 | `Settings.jsx` (getInfo, checkUpdates). |

---

## F15: Reception Shield Implementation Map

The Reception Shield enforces least-privilege visibility across the application. When `user.role === 'reception'`:

### 1. Dashboard Page Shield
- **Today's Revenue Metric (L335-L359)**: Completely hidden. Only rendered when `isOwner === true`.
- **Active Members Metric Card (L365-L387)**: Completely hidden. Only rendered when `isOwner === true`.
- **Outstanding Balances Card (L410-L430)**: Displays total member count with debt, but total EGP amount is masked. `isOwner && debtsTotal > 0 ? `${debtsTotal.toLocaleString()} EGP Total` : 'Unpaid Balances'`.
- **Expiring Soon Alert Table (L455)**: Takes full screen width (`col-span-full w-full`) for reception, while owner view shares grid with Recent Activity (`lg:col-span-2`).
- **Recent Activity / Transactions List (L538-L574)**: Completely unmounted for reception. Rendered only when `isOwner === true`.
- **Payments API Call (L70)**: `isOwner ? window.electronAPI.payments.getAll() : Promise.resolve({ success: true, payments: [] })`. Reception never triggers the payments query.

### 2. Clients Page Shield
- **Active Filter Tab**: Hidden from reception. Reception cannot filter directly by the `ACTIVE` status tab.
- **Cached Tab Reset**: If `alpha_clients_view_state` in `sessionStorage` contains `activeTab === 'ACTIVE'`, it is reset to `ALL` when accessed by reception.
- **Outstanding Debt Totals**: Total gym-wide debt EGP figure is hidden; only client-level debt records are displayed when viewing individual debts.

### 3. Reports Page Shield
- **Route Level Shield**: Entire Reports page is restricted to owner. Reception navigating to `/reports` is redirected to `/dashboard` or presented with access denied.

### 4. Settings Page Shield
- **Sensitive Tabs Role Gate**: Backup, Database Restore, Telegram Bot credentials, and User Management tabs are hidden or disabled for reception.

---

## F16: Clients IPC Map (Helpers, Domain Math, Repository SQL, and Side Effects)

Source: `.baseline/electron/ipc/clients.ipc.js` (998 LOC, 12 IPC channels).

### 1. Helper & Constant Inventory (L1-L152)

| Helper / Constant | Baseline Range | Purpose / Behavior | Extraction Target |
|---|---|---|---|
| `generateNextClientCode` | L6-L35 | Scans existing client codes (`SELECT client_code FROM clients WHERE client_code IS NOT NULL AND client_code != ''`), parses trailing numbers via regex `/\d+/g`, finds max numeric value, formats sequential string `AG-${String(nextNum).padStart(4, '0')}`, and checks collision in a while loop (`SELECT 1 FROM clients WHERE client_code = ?`). | Formatting / extraction: `electron/domain/clientCode.js`<br>SQL queries: `electron/repositories/clients.repo.js`<br>Orchestration: `electron/services/clients.service.js` |
| `mimeFromExt` | L37-L44 | Pure string helper mapping image extensions (`jpg`, `jpeg`, `png`, `webp`, `gif`) to MIME types (`image/jpeg`, `image/png`, etc.). Default fallback: `image/jpeg`. | `electron/integrations/fs/photoStorage.js` |
| `resolvePhotoPath` | L46-L61 | Resolves stored photo path defensively. Checks existence as-is, joins relative path with `userData`, or falls back to `userData/client-photos/<basename>`. Returns resolved absolute path or `null`. | `electron/integrations/fs/photoStorage.js` |
| `photoToDataUrl` | L63-L73 | Resolves photo file path via `resolvePhotoPath`, reads file synchronously via `fs.readFileSync`, converts to base64, and returns data URI string `data:<mime>;base64,<data>`. Returns `null` on missing file or error. | `electron/integrations/fs/photoStorage.js` |
| `computeClientStatus` | L83-L151 | Evaluates multi-tier client subscription status: (1) `frozen` if any sub has `status = 'frozen'`, (2) `active` if sub has `status = 'active'` or `DATE(end_date) >= today`, (3) `expired` if past end date and `days_since_expiry <= 30`, (4) `inactive` if past end date and `days_since_expiry > 30`, (5) `NO_PLAN` if no subscriptions exist. Returns `{ sub_status, computed_status, latest_end_date, days_left, days_since_expiry, freeze_reason }`. | SQL queries: `electron/repositories/clients.repo.js`<br>Pure calculation: `electron/domain/subscriptionRules.js` / `electron/domain/clientStatus.js`<br>Method: `electron/services/clients.service.js` |

### 2. Pure Debt & Financial Calculations

Pure math extracted to `electron/domain/money.js`:
- Client subscription creation math (L537-L540):
  - `calculatePlanPricing({ price, planPrice, defaultPrice, paidAmount })`:
    - `planPrice = Number(price ?? planPrice ?? defaultPrice ?? 0)`
    - `paid = Number(paidAmount ?? planPrice)`
    - `remaining = Math.max(0, Number((planPrice - paid).toFixed(2)))`
- Debt settlement calculation (L923, L951-L963):
  - `cleanAmount = Number(parseFloat(amount || 0).toFixed(2))`
  - Per-subscription deduction: `deduction = Math.min(currentSubRemaining, amountLeftToApply)`
  - Sub remaining update: `newRemaining = Math.max(0, currentSubRemaining - deduction)`
  - Sub paid update: `newPaid = paid_amount + deduction`
  - Remaining to apply: `amountLeftToApply = Number((amountLeftToApply - deduction).toFixed(2))`

### 3. Handler Side Effects and Table Access Matrix

| Handler | Lines | Reads Tables | Writes Tables | Uses `db.transaction` | Side Effects / Notes |
|---|---|---|---|---|---|
| `clients:getAll` | L153-L315 | `clients`, `subscriptions` | None | No | Calls `syncAllSubscriptionStatuses`. Enriches rows with `computeClientStatus`, resolves photo data URLs, computes KPI counts. |
| `clients:getStats` | L316-L382 | `clients`, `subscriptions` | None | No | Calls `syncAllSubscriptionStatuses`. Iterates clients, runs `computeClientStatus`, returns total/active/frozen/expired counts. |
| `clients:getById` | L383-L497 | `clients`, `subscriptions`, `packages`, `body_progress`, `payments` | None | No | Calls `syncAllSubscriptionStatuses`. Resolves photo data URL, computes status, loads active sub, sub history, body progress, payments. |
| `clients:getPayments` | L498-L513 | `payments`, `subscriptions`, `packages` | None | No | Returns payment list with joined package title for client. |
| `clients:create` | L514-L693 | `clients`, `packages`, `plans` | `clients`, `subscriptions`, `payments`, `transactions` | YES (`insertTransaction`) | Generates client code. Inserts client. If plan chosen: inserts subscription, inserts payment (if paid > 0), inserts transaction (`INCOME` / `MEMBERSHIP`). |
| `clients:update` | L694-L724 | None | `clients` | No | Dynamic column update for client profile fields. |
| `clients:delete` | L725-L796 | `clients` | `transactions`, `payments`, `checkins`, `attendance`, `body_progress`, `alerts`, `subscriptions`, `clients` | YES (`runDelete`) | Owner check (`userRole === 'owner'`). Deletes or anonymizes (`client_id = NULL`) transactions and payments depending on `purgeFinancials`. Deletes checkins, attendance, body_progress, alerts, subscriptions, client record. Deletes photo file on disk if exists. |
| `clients:uploadPhoto` | L797-L862 | `clients` | `clients` | No | Shows `dialog.showOpenDialog` if no path provided. Deletes old photo file on disk. Copies new file to `userData/client-photos/`. Updates `clients.profile_photo`. Returns data URL. |
| `clients:deletePhoto` | L863-L870 | `clients` | `clients` | No | Deletes photo file on disk via `fs.unlinkSync`. Sets `clients.profile_photo = NULL`. |
| `clients:removePhoto` | L871-L880 | `clients` | `clients` | No | Alias forwarding to `handleDeletePhoto`. |
| `clients:getTodayBirthdays` | L881-L920 | `clients` | None | No | Queries clients with non-empty `date_of_birth`. Parses date and compares month/day against current local date. |
| `clients:settleDebt` | L921-L998 | `clients`, `subscriptions` | `subscriptions`, `clients`, `transactions`, `payments` | YES (`runSettlement`) | Validates `cleanAmount <= remaining_debt`. In transaction: allocates payment across unpaid subscriptions chronologically, updates client `remaining_debt`, inserts `transactions` (`INCOME` / `DEBT_SETTLEMENT`), inserts `payments` (`debt_settlement`). |

---

## F17

### Baseline Overview (`.baseline/electron/ipc/subscriptions.ipc.js`, 840 LOC)

Top-level imports and pure helpers:
- `ipcMain` from `'electron'`
- `db` from `'../db'`
- `getLocalDateStr(d = new Date())`: formats Date to local `YYYY-MM-DD` string (uses `d.getFullYear()`, `d.getMonth() + 1`, `d.getDate()`).
- `addDays(dateStr, days)`: parses date as UTC (`Date.UTC(y, m - 1, d + days)`), returns `YYYY-MM-DD`.
- `daysBetween(fromDateStr, toDateStr)`: calculates `Math.max(1, Math.floor((to - from) / 86400000))`.
- `applyUnfreeze(sub)`: calls `db.unfreezeSubscriptionRecord(db, sub, new Date().toISOString().split('T')[0])`.

### Handler Summary Table

| Handler | Lines | Inputs | Tables Read | Tables Written | `db.transaction` | `syncAllSubscriptionStatuses` | Notes |
|---|---|---|---|---|---|---|---|
| `subscriptions:create` | L17-L116 | `args = { client_id, package_id, plan_id, start_date, price, planPrice, paid_amount, paidAmount, note }` | `packages`, `plans` | `subscriptions`, `clients`, `payments`, `transactions` | YES (`db.transaction`) | YES (after tx) | Creates new subscription, updates client start/end/status/debt, logs payment and transaction (`INCOME` / `MEMBERSHIP`). |
| `subscriptions:renew` | L117-L224 | `{ client_id, package_id, start_date, price, paid_amount, note, stack_after_current, stackAfterCurrent }` | `packages`, `subscriptions` | `subscriptions`, `clients`, `payments`, `transactions` | YES (`db.transaction`) | YES (before + after tx) | Stacks after active plan if requested, updates client end_date/status/debt, logs payment and transaction. |
| `subscriptions:freeze` | L225-L305 | `{ subscription_id, subscriptionId, clientId, reason, mode, freeze_days }` | `subscriptions` | `subscriptions`, `clients` | YES (`runFreeze`) | YES (after tx) | Freezes active sub (timed or indefinite), sets client status/is_frozen to frozen. |
| `subscriptions:unfreeze` | L318-L347 | `{ subscription_id, subscriptionId, clientId }` | `subscriptions` | `subscriptions`, `clients` | YES (`runUnfreeze`) | YES (after tx) | Unfreezes sub, shifts end_date by frozen days, sets client status to active and updates client end_date. |
| `subscriptions:checkIn` | L348-L428 | `{ query }` | `clients`, `subscriptions`, `packages` | `checkins` | No | YES (at start) | Queries client by code/phone/name. Checks frozen sub, then active sub. If valid, logs checkin row. If expired, returns EXPIRED. |
| `checkin:create` | L429-L443 | `{ clientId, notes }` | None | `checkins` | No | YES (after insert) | Direct checkin entry insertion. |
| `subscriptions:getHistory` | L444-L466 | `{ client_id }` | `subscriptions`, `packages` | None | No | YES (at start) | Fetches full subscription history with computed status. |
| `subscriptions:update` | L467-L713 | `args = { subscriptionId, subscription_id, id, clientId, client_id, package_id, plan_id, planId, price, paidAmount, paid_amount, startDate, start_date, endDate, end_date, note, userRole, role }` | `subscriptions`, `packages`, `plans`, `payments`, `transactions` | `subscriptions`, `payments`, `transactions`, `clients` | YES (`runUpdate`) | YES (after tx) | Updates subscription fields, updates/creates payment and transaction ledger, recalculates debt and client status/dates. |
| `subscriptions:delete` | L714-L839 | `args = { clientId, client_id, subscriptionId, subscription_id, id, userRole, role }` | `subscriptions`, `payments`, `transactions` | `transactions`, `payments`, `subscriptions`, `clients` | YES (`runVoid`) | YES (after tx) | Owner check (`effectiveRole === 'owner'`). Deletes transactions, payments, subscription, recalculates debt, rolls back client status and dates. |

---

### Detailed Handler Specifications

#### 1. `subscriptions:create` (L17-L116)
- **Inputs:** `args = { client_id, package_id, plan_id, start_date, price, planPrice, paid_amount, paidAmount, note }`
- **Reads:**
  - `packages` / `plans`: `SELECT * FROM packages WHERE id = ?` with fallback `SELECT * FROM plans WHERE id = ?`. Returns `{ error: 'Package not found' }` if missing.
- **Calculations:**
  - `durationDays = pkg.duration_days || 30`
  - `rawPrice = price ?? planPrice ?? pkg.default_price ?? pkg.price ?? 0`
  - `subPrice = Math.max(0, Number(parseFloat(rawPrice !== '' && rawPrice !== undefined ? rawPrice : 0).toFixed(2)))`
  - `rawPaid = (paid_amount !== undefined && paid_amount !== '') ? paid_amount : ((paidAmount !== undefined && paidAmount !== '') ? paidAmount : subPrice)`
  - `amountPaid = Math.max(0, Number(parseFloat(rawPaid).toFixed(2)))`
  - `remainingAmount = Math.max(0, Number((subPrice - amountPaid).toFixed(2)))`
  - `today = getLocalDateStr()`
  - `startDate = start_date || today`
  - `endDate = addDays(startDate, durationDays - 1)`
  - `initialStatus = endDate < today ? 'expired' : 'active'`
- **Transaction Boundary:** Wrapped in `db.transaction(() => { ... })()`
- **Writes:**
  - `subscriptions`:
    - If `startDate <= today`: `UPDATE subscriptions SET status = 'expired' WHERE client_id = ? AND status = 'active'`
    - `INSERT INTO subscriptions (client_id, package_id, plan_id, start_date, end_date, duration_days, price, paid_amount, remaining_amount, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  - `clients`:
    - `UPDATE clients SET start_date = ?, end_date = ?, status = 'active', remaining_debt = (SELECT COALESCE(SUM(remaining_amount), 0) FROM subscriptions WHERE client_id = ?) WHERE id = ?`
  - `payments`:
    - `INSERT INTO payments (client_id, subscription_id, amount, type, note) VALUES (?, ?, ?, 'subscription', ?)` with note `note || ('Subscription: ' + pkg.title)`
  - `transactions`:
    - `INSERT INTO transactions (client_id, subscription_id, type, amount, category, date, notes) VALUES (?, ?, 'INCOME', ?, 'MEMBERSHIP', date('now', 'localtime'), ?)` with fallback omitting `subscription_id`
- **Sync:** Calls `db.syncAllSubscriptionStatuses(db)` immediately after transaction.
- **Return Shape:**
  - Success: `{ success: true, subscription_id: subId, start_date: startDate, end_date: endDate, duration_days: durationDays, price: subPrice, paid_amount: amountPaid, remaining_amount: remainingAmount, status: initialStatus }`
  - Failure: `{ error: err.message }`

---

#### 2. `subscriptions:renew` (L117-L224)
- **Inputs:** `{ client_id, package_id, start_date, price, paid_amount, note, stack_after_current, stackAfterCurrent }`
- **Initial Sync:** Calls `db.syncAllSubscriptionStatuses(db)` on entry.
- **Reads:**
  - `packages`: `SELECT * FROM packages WHERE id = ?`. Returns `{ error: 'Package not found' }` if missing.
  - `subscriptions`: `SELECT id, start_date, end_date, status FROM subscriptions WHERE client_id = ? AND end_date IS NOT NULL ORDER BY end_date DESC LIMIT 1`
- **Calculations:**
  - `durationDays = pkg.duration_days || 30`
  - `subPrice = Math.max(0, Number(parseFloat(price !== undefined && price !== '' ? price : (pkg.default_price || 0)).toFixed(2)))`
  - `amountPaid = Math.max(0, Number(parseFloat(paid_amount !== undefined && paid_amount !== '' ? paid_amount : subPrice).toFixed(2)))`
  - `remainingAmount = Math.max(0, Number((subPrice - amountPaid).toFixed(2)))`
  - `today = getLocalDateStr()`
  - `hasActivePlan = Boolean(latestSub && latestSub.end_date && latestSub.end_date >= today)`
  - `shouldStack = (stack_after_current !== undefined ? Boolean(stack_after_current) : (stackAfterCurrent !== undefined ? Boolean(stackAfterCurrent) : true))`
  - Consecutive Stacking Rule:
    - If `hasActivePlan && shouldStack && !start_date`:
      - `startDateStr = addDays(latestSub.end_date, 1)`
      - `endDateStr = addDays(startDateStr, durationDays - 1)`
    - Else:
      - `baseDateStr = start_date || today`
      - `startDateStr = baseDateStr`
      - `endDateStr = addDays(baseDateStr, durationDays - 1)`
- **Transaction Boundary:** Wrapped in `db.transaction(() => { ... })()`
- **Writes:**
  - `subscriptions`:
    - If `startDateStr <= today`: `UPDATE subscriptions SET status = 'expired' WHERE client_id = ? AND status = 'active'`
    - `INSERT INTO subscriptions (client_id, package_id, start_date, end_date, duration_days, price, paid_amount, remaining_amount, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')`
  - `clients`:
    - `UPDATE clients SET end_date = CASE WHEN end_date IS NULL OR end_date < ? THEN ? ELSE end_date END, status = 'active', remaining_debt = (SELECT COALESCE(SUM(remaining_amount), 0) FROM subscriptions WHERE client_id = ?) WHERE id = ?`
  - `payments`:
    - `INSERT INTO payments (client_id, subscription_id, amount, type, note) VALUES (?, ?, ?, 'renewal', ?)` with note `note || ('Renewal: ' + pkg.title)`
  - `transactions`:
    - `INSERT INTO transactions (client_id, subscription_id, type, amount, category, date, notes) VALUES (?, ?, 'INCOME', ?, 'MEMBERSHIP', date('now', 'localtime'), ?)` with fallback omitting `subscription_id`
- **Sync:** Calls `db.syncAllSubscriptionStatuses(db)` immediately after transaction.
- **Return Shape:**
  - Success: `{ success: true, subscription_id: subId, start_date: startDateStr, end_date: endDateStr, duration_days: durationDays, price: subPrice, paid_amount: amountPaid, remaining_amount: remainingAmount }`
  - Failure: `{ error: err.message }`

---

#### 3. `subscriptions:freeze` (L225-L317)
- **Inputs:** `{ subscription_id, subscriptionId, clientId, reason, mode = 'indefinite', freeze_days }`
- **Reads:**
  - `subscriptions`: `SELECT * FROM subscriptions WHERE id = ?`. Returns `{ error: 'Subscription not found' }` if missing.
  - Validation: If `sub.status !== 'active'`, returns `{ error: "Cannot freeze subscription with status '" + sub.status + "'" }`.
- **Calculations:**
  - `targetClientId = clientId || sub.client_id`
  - `today = new Date().toISOString().split('T')[0]`
  - `freezeMode = mode === 'timed' ? 'timed' : 'indefinite'`
  - If `freezeMode === 'timed'`:
    - `days = parseInt(freeze_days, 10)`
    - If `!days || days < 1`: throws Error `'Freeze days must be a positive number for timed freeze.'`
    - `freezeEndDate = addDays(today, days)`
- **Transaction Boundary:** Wrapped in `runFreeze = db.transaction(() => { ... }); runFreeze()`
- **Writes:**
  - Timed mode:
    - `subscriptions`: `UPDATE subscriptions SET status = 'frozen', is_frozen = 1, freeze_date = ?, frozen_on = ?, freeze_reason = ?, freeze_mode = 'timed', freeze_end_date = ? WHERE id = ?`
    - `clients`: `UPDATE clients SET status = 'frozen', is_frozen = 1 WHERE id = ?`
  - Indefinite mode:
    - `subscriptions`: `UPDATE subscriptions SET status = 'frozen', is_frozen = 1, freeze_date = ?, frozen_on = ?, freeze_reason = ?, freeze_mode = 'indefinite', freeze_end_date = NULL WHERE id = ?`
    - `clients`: `UPDATE clients SET status = 'frozen', is_frozen = 1 WHERE id = ?`
- **Sync:** Calls `db.syncAllSubscriptionStatuses(db)` immediately after transaction.
- **Return Shape:**
  - Success: `{ success: true, frozen_on: today, freeze_mode: freezeMode, end_date: sub.end_date, [freeze_end_date: freezeEndDate] }`
  - Failure: `{ error: err.message }`

---

#### 4. `subscriptions:unfreeze` (L318-L347)
- **Inputs:** `{ subscription_id, subscriptionId, clientId }`
- **Reads:**
  - `subscriptions`: `SELECT * FROM subscriptions WHERE id = ?`. Returns `{ error: 'Subscription not found' }` if missing.
  - Validation: If `sub.status !== 'frozen'`, returns `{ error: 'Subscription is not frozen' }`.
- **Calculations:**
  - Delegated to `applyUnfreeze(sub)` -> `db.unfreezeSubscriptionRecord(db, sub, today)`.
  - Computes `frozenDays = daysBetween(frozenOn, today)`.
  - Calculates shifted `newEndDate = addDays(sub.end_date, frozenDays)`.
  - Updates subscription in DB: `status = 'active'`, `is_frozen = 0`, `end_date = newEndDate`, `frozen_days = (frozen_days || 0) + frozenDays`, clears freeze fields (`freeze_date = NULL`, `frozen_on = NULL`, `freeze_end_date = NULL`, `freeze_reason = NULL`, `freeze_mode = NULL`).
- **Transaction Boundary:** Wrapped in `runUnfreeze = db.transaction(() => { ... }); runUnfreeze()`
- **Writes:**
  - `subscriptions`: updated via `db.unfreezeSubscriptionRecord`
  - `clients`: `UPDATE clients SET status = 'active', is_frozen = 0, end_date = ? WHERE id = ?` (`result.end_date`, `targetClientId`)
- **Sync:** Calls `db.syncAllSubscriptionStatuses(db)` immediately after transaction.
- **Return Shape:**
  - Success: `{ success: true, subscription_id, end_date: newEndDate, frozen_days_added: frozenDays, new_status: 'active' }`
  - Failure: `{ error: err.message }`

---

#### 5. `subscriptions:checkIn` (L348-L428)
- **Inputs:** `{ query }`
- **Initial Sync:** Calls `db.syncAllSubscriptionStatuses(db)` on entry.
- **Reads:**
  - If `!query`: returns `{ status: 'NOT_FOUND' }`
  - `clients`: `SELECT * FROM clients WHERE client_code = ? OR phone = ? OR name LIKE ? LIMIT 1` (`query`, `query`, `%query%`). Returns `{ success: true, status: 'NOT_FOUND' }` if not found.
  - Check frozen sub: `SELECT s.*, p.title as package_title FROM subscriptions s LEFT JOIN packages p ON s.package_id = p.id WHERE s.client_id = ? AND s.status = 'frozen' ORDER BY s.id DESC LIMIT 1`. If found, returns `{ success: true, client, subscription: { ...frozenSub, status: 'frozen' }, status: 'FROZEN' }`.
  - Check active sub: `SELECT s.*, p.title as package_title FROM subscriptions s LEFT JOIN packages p ON s.package_id = p.id WHERE s.client_id = ? AND s.status = 'active' AND DATE(s.end_date) >= DATE('now', 'localtime') ORDER BY s.end_date DESC LIMIT 1`.
  - If no active sub: lookup last sub `SELECT s.*, p.title as package_title FROM subscriptions s LEFT JOIN packages p ON s.package_id = p.id WHERE s.client_id = ? ORDER BY s.id DESC LIMIT 1`. Returns `{ success: false, status: 'EXPIRED', message: 'Subscription Expired', client, subscription: lastSub || null }`.
- **Writes:**
  - `checkins`: If active sub exists, inserts `INSERT INTO checkins (client_id, checkin_time, notes) VALUES (?, datetime('now', 'localtime'), ?)` (`client.id`, `'Regular checkin'`) in try/catch.
- **Transaction Boundary:** None.
- **Return Shape:**
  - Valid: `{ success: true, client, subscription: { ...activeSub, status: 'active' }, status: 'VALID' }`
  - Frozen: `{ success: true, client, subscription: { ...frozenSub, status: 'frozen' }, status: 'FROZEN' }`
  - Expired: `{ success: false, status: 'EXPIRED', message: 'Subscription Expired', client, subscription: lastSub || null }`
  - Not found: `{ success: true, status: 'NOT_FOUND' }` (or `{ status: 'NOT_FOUND' }` if query empty)
  - Failure: `{ error: err.message }`

---

#### 6. `checkin:create` (L429-L443)
- **Inputs:** `{ clientId, notes }`
- **Writes:**
  - `checkins`: `INSERT INTO checkins (client_id, checkin_time, notes) VALUES (?, datetime('now', 'localtime'), ?)` (`clientId`, `notes || 'Regular checkin'`)
- **Transaction Boundary:** None.
- **Sync:** Calls `db.syncAllSubscriptionStatuses(db)` immediately after insertion.
- **Return Shape:**
  - Success: `{ success: true }`
  - Failure: `{ error: err.message }`

---

#### 7. `subscriptions:getHistory` (L444-L466)
- **Inputs:** `{ client_id }`
- **Initial Sync:** Calls `db.syncAllSubscriptionStatuses(db)` on entry.
- **Reads:**
  - `subscriptions`, `packages`: `SELECT s.*, p.title as package_title, CASE WHEN s.status = 'frozen' THEN 'frozen' WHEN DATE(s.end_date) < DATE('now', 'localtime') THEN 'expired' ELSE s.status END as computed_status FROM subscriptions s LEFT JOIN packages p ON s.package_id = p.id WHERE s.client_id = ? ORDER BY s.id DESC` (`client_id`)
- **Transaction Boundary:** None.
- **Writes:** None.
- **Return Shape:**
  - Success: `{ success: true, history }`
  - Failure: `{ error: err.message }`

---

#### 8. `subscriptions:update` (L467-L713)
- **Inputs:** `args = { subscriptionId, subscription_id, id, clientId, client_id, package_id, plan_id, planId, price, paidAmount, paid_amount, startDate, start_date, endDate, end_date, note, userRole, role }`
- **Validation & Reads:**
  - `subId = subscriptionId || subscription_id || id`. Returns `{ success: false, error: 'Subscription ID is required' }` if missing.
  - `subscriptions`: `SELECT * FROM subscriptions WHERE id = ?`. Returns `{ success: false, error: 'Subscription not found' }` if missing.
  - `targetClientId = clientId || client_id || sub.client_id`
  - `chosenPkgId = package_id || plan_id || planId || sub.package_id`
  - If `chosenPkgId`: `SELECT * FROM packages WHERE id = ?` or `SELECT * FROM plans WHERE id = ?`
- **Calculations:**
  - `newStartDate = startDate || start_date || sub.start_date`
  - `newEndDate = endDate || end_date || sub.end_date`
  - `rawPrice = (price !== undefined && price !== '') ? price : sub.price`
  - `cleanPrice = Math.max(0, Number(parseFloat(rawPrice !== '' && rawPrice !== undefined ? rawPrice : 0).toFixed(2)))`
  - `rawPaid = (paidAmount !== undefined && paidAmount !== '') ? paidAmount : ((paid_amount !== undefined && paid_amount !== '') ? paid_amount : sub.paid_amount)`
  - `cleanPaid = Math.max(0, Number(parseFloat(rawPaid !== '' && rawPaid !== undefined ? rawPaid : 0).toFixed(2)))`
  - `remainingAmount = Math.max(0, Number((cleanPrice - cleanPaid).toFixed(2)))`
  - `today = getLocalDateStr()`
  - Status evaluation: `computedStatus = sub.status; if (sub.status !== 'frozen') { computedStatus = (newEndDate && newEndDate < today) ? 'expired' : 'active'; }`
  - Duration calculation: `if (newStartDate && newEndDate) { durationDays = Math.max(1, daysBetween(newStartDate, newEndDate) + 1); } else if (pkg && pkg.duration_days) { durationDays = pkg.duration_days; } else { durationDays = sub.duration_days; }`
- **Transaction Boundary:** Wrapped in `runUpdate = db.transaction(() => { ... }); runUpdate()`
- **Writes:**
  - 1. `subscriptions`:
    `UPDATE subscriptions SET package_id = ?, plan_id = ?, start_date = ?, end_date = ?, duration_days = ?, price = ?, paid_amount = ?, remaining_amount = ?, status = ? WHERE id = ?`
  - 2. `payments`:
    - Lookup: `SELECT id FROM payments WHERE subscription_id = ? ORDER BY id DESC LIMIT 1`
    - If found: `UPDATE payments SET amount = ?, note = COALESCE(?, note) WHERE id = ?`
    - Else if `cleanPaid > 0`: `INSERT INTO payments (client_id, subscription_id, amount, type, note) VALUES (?, ?, ?, 'subscription', ?)`
  - 3. `transactions`:
    - Lookup: `SELECT id FROM transactions WHERE subscription_id = ? ORDER BY id DESC LIMIT 1`
    - If found: `UPDATE transactions SET amount = ?, notes = COALESCE(?, notes) WHERE id = ?`
    - Else fallback lookup: `SELECT id FROM transactions WHERE client_id = ? AND amount = ? ORDER BY id DESC LIMIT 1` (`sub.paid_amount`). If found: `UPDATE transactions SET amount = ?, subscription_id = ?, notes = COALESCE(?, notes) WHERE id = ?`. Else if `cleanPaid > 0`: `INSERT INTO transactions (client_id, subscription_id, type, amount, category, date, notes) VALUES (?, ?, 'INCOME', ?, 'MEMBERSHIP', date('now', 'localtime'), ?)`
  - 4. Debt aggregation:
    - `SELECT COALESCE(SUM(remaining_amount), 0) AS total_debt FROM subscriptions WHERE client_id = ?`
  - 5. `clients` status and dates update:
    - Check frozen sub: `SELECT * FROM subscriptions WHERE client_id = ? AND status = 'frozen' ORDER BY id DESC LIMIT 1`. If found: `UPDATE clients SET start_date = ?, end_date = ?, status = 'frozen', is_frozen = 1, remaining_debt = ? WHERE id = ?`.
    - Else check active sub: `SELECT * FROM subscriptions WHERE client_id = ? AND status = 'active' AND (end_date IS NULL OR DATE(end_date) >= DATE('now', 'localtime')) ORDER BY end_date DESC, id DESC LIMIT 1`. If found: `UPDATE clients SET start_date = ?, end_date = ?, status = 'active', is_frozen = 0, remaining_debt = ? WHERE id = ?`.
    - Else check latest sub: `SELECT * FROM subscriptions WHERE client_id = ? ORDER BY end_date DESC, id DESC LIMIT 1`. If found: `UPDATE clients SET start_date = ?, end_date = ?, status = ?, is_frozen = 0, remaining_debt = ? WHERE id = ?` (`subStatus = (latestSub.end_date && latestSub.end_date < today) ? 'expired' : 'active'`).
    - Else (no subs): `UPDATE clients SET start_date = NULL, end_date = NULL, status = 'active', is_frozen = 0, remaining_debt = ? WHERE id = ?`.
- **Sync:** Calls `db.syncAllSubscriptionStatuses(db)` immediately after transaction.
- **Return Shape:**
  - Success: `{ success: true, subscription_id: subId, remaining_amount: remainingAmount }`
  - Failure: `{ success: false, error: err.message }`

---

#### 9. `subscriptions:delete` (L714-L839)
- **Inputs:** `args = { clientId, client_id, subscriptionId, subscription_id, id, userRole, role }`
- **Validation & RBAC:**
  - `subId = subscriptionId || id || subscription_id`. Returns `{ success: false, error: 'Subscription ID is required' }` if missing.
  - Role check: `effectiveRole = (userRole || role || '').toLowerCase()`. If `effectiveRole !== 'owner'`, returns `{ success: false, error: 'Unauthorized: Only gym owners can delete subscriptions' }`.
- **Transaction Boundary:** Wrapped in `runVoid = db.transaction(() => { ... }); runVoid()`
- **Reads inside Transaction:**
  - `subscriptions`: `SELECT * FROM subscriptions WHERE id = ?`. If missing, throws Error `'Subscription not found'`. `targetClientId = clientId || client_id || sub.client_id`.
  - `payments`: `SELECT * FROM payments WHERE subscription_id = ?` (to find payments needing linked transaction deletion).
  - `transactions`: `SELECT id FROM transactions WHERE client_id = ? AND amount = ? ORDER BY id DESC LIMIT 1` (per payment).
  - Debt aggregation: `SELECT COALESCE(SUM(remaining_amount), 0) AS total_debt FROM subscriptions WHERE client_id = ?`.
  - Remaining sub checks: frozen sub query, active sub query, and previous sub fallback query.
- **Writes inside Transaction:**
  - `transactions`:
    - `DELETE FROM transactions WHERE subscription_id = ?` with fallback `DELETE FROM transactions WHERE client_id = ? AND created_at = ?`
    - Per payment transaction match: `DELETE FROM transactions WHERE id = ?`
  - `payments`: `DELETE FROM payments WHERE subscription_id = ?`
  - `subscriptions`: `DELETE FROM subscriptions WHERE id = ?`
  - `clients`:
    - If frozen sub remains: `UPDATE clients SET start_date = ?, end_date = ?, status = 'frozen', is_frozen = 1, remaining_debt = ? WHERE id = ?`
    - Else if active sub remains: `UPDATE clients SET start_date = ?, end_date = ?, status = 'active', is_frozen = 0, remaining_debt = ? WHERE id = ?`
    - Else if previous sub remains: `UPDATE clients SET start_date = ?, end_date = ?, status = ?, is_frozen = 0, remaining_debt = ? WHERE id = ?` (`prevStatus = (previousSub.end_date && previousSub.end_date < today) ? 'expired' : 'active'`)
    - Else (no remaining subs): `UPDATE clients SET start_date = NULL, end_date = NULL, status = 'active', is_frozen = 0, remaining_debt = ? WHERE id = ?`
- **Sync:** Calls `db.syncAllSubscriptionStatuses(db)` immediately after transaction.
- **Return Shape:**
  - Success: `{ success: true }`
  - Failure: `{ success: false, error: err.message }`

