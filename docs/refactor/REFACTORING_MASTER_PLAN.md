# GYM PRO: REFACTORING MASTER PLAN (STAGE 1, ZERO REGRESSION)

| Field | Value |
| :--- | :--- |
| Project | Gym Pro, `d:\Projects\gym-pro` |
| Stage | Stage 1: behavior-preserving refactor. NO new features. NO behavior change. |
| Executor | Antigravity IDE, model `GPT-OSS 120B Medium` (weak model: needs tiny steps, exact commands) |
| Ground truth | `docs/refactor/CODEBASE_AUDIT_REPORT.md` (static audit, 20 backend files / 5,583 LOC, 25 frontend files / 9,263 LOC, 82 IPC channels, 6 push events) |
| Save this file as | `docs/refactor/REFACTORING_MASTER_PLAN.md` |

## 0. HOW ANTIGRAVITY MUST USE THIS DOCUMENT

1. At the start of every session, read Section 1 and Section 2 completely. Then read `.agents/rules/refactoring-guardrails.md` (created in Step 0.6).
2. Open `docs/refactor/PROGRESS.md` and find the next unchecked step in Section 5 (first `- [ ]` in order).
3. Execute ONLY that step. Do not look ahead. Do not combine steps.
4. Run the step's Verify command(s). Compare with the expected result.
5. If it passes: commit with the step's commit message, change that step's `- [ ]` to `- [x]` in this file (this is the only edit allowed to this file), and append one line to `docs/refactor/PROGRESS.md`.
6. STOP and wait for the user when you reach a step marked `[H]` (human) or a line starting with `CHECKPOINT`.
7. Never skip a failing gate. Never "fix forward" past a red gate.

Why this plan looks heavy: the app has no automated tests today. Phase 0 builds a **differential test oracle** (old code vs new code, same inputs, compare outputs) so that every later step is machine-verified. After Phase 0, a green gate means "behavior is identical to the baseline", not "it compiles".

---

# SECTION 1: EXECUTION RULES AND WEAK-MODEL GUARDRAILS

## 1.1 Prime directives (never violate)

1. **Behavior preservation.** After every step the app must behave and look identical to the baseline tag `pre-refactor-baseline`.
2. **Move, never rewrite.** Copy original code verbatim into the new file. Do not simplify, reorder statements, rename variables, change error message text, change `console.log` text, or "clean up".
3. **One concern per step.** Touch at most 3 files per step, move at most about 150 lines per step (exceptions are stated in the step).
4. **Frozen identifiers** (never change): IPC channel names, IPC return shapes, `window.electronAPI` surface and `electron/preload.js` (file is frozen), DB table/column names, `sessionStorage`/`localStorage` keys, CSS class strings, color hex values, `bill/bill.html`, `bill/logo.png`, `electron/package.json`.
5. **Dual module system.** `electron/` is CommonJS (`require`, `module.exports`). `src/` is ESM (`import`, `export`). NEVER convert `electron/` to ESM. NEVER delete or edit `electron/package.json` (`{ "type": "commonjs" }`). All new Node verification scripts use the **`.cjs` extension** (see 1.1 note below).
6. **No new dependencies** except where a step says so explicitly (only Step 10.2).
7. **No new features.** Stage 2 seams (Section 6) are empty hooks only.
8. **Never touch** `d:\Projects\gym-0`, the real `%APPDATA%\gym-pro\gym-pro.db`, or `%APPDATA%\alpha-gym`.
9. **No long dashes.** Do not write the characters U+2014 or U+2013 in any file you create. Use `-`, `:` or `->` instead.
10. **If unsure, STOP.** Do not invent file paths, function names, or imports. Print the report in 1.9 with `STATUS: BLOCKED`.

> NOTE on `scripts/package.json`: the brief suggested adding `scripts/package.json` with `{ "type": "commonjs" }`. This plan deliberately does NOT do that. The existing files `scripts/publish-release.js`, `scripts/serve-update.js` and `scripts/recon-audit.js` run today as ESM (root `"type": "module"`). A commonjs `scripts/package.json` would silently break them. Using `.cjs` for every new script gives the same safety with zero risk.

## 1.2 Step types

| Tag | Name | Meaning |
| :--- | :--- | :--- |
| `[V]` | Verify/Recon | Read-only, or writes only docs (`docs/refactor/*`). No source change. |
| `[A]` | Add | Create NEW files only. Nothing existing is edited. Build and gate stay green because nothing uses the new files yet. |
| `[W]` | Wire | Switch exactly ONE call site / ONE handler / ONE JSX region to use new code. Edits an existing file. |
| `[M]` | Move | Move one block verbatim into a new file AND replace the original with an import/call in the same step. Allowed ONLY for: startup migrations, pure helpers, and frontend inner components that already exist as functions. |
| `[R]` | Remove | Delete code that now has zero references. Only after its replacement was wired and verified. |
| `[H]` | Human | Stop. Print the checklist. Wait for the user to reply `CONTINUE`. |

Strangler Fig order for every module: `[A]` (new code, unused) -> `[W]` one by one -> `[R]` (delete dead code).

## 1.3 Source of truth for original code: `.baseline/`

Step 0.8 creates `.baseline/` (git-ignored): an extracted copy of `electron/`, `bill/`, `src/`, `public/` and `package.json` from tag `pre-refactor-baseline`. All **Read:** instructions and all line numbers in this plan refer to files under `.baseline/` (their line numbers never shift). To find the same code in the live file, search for the channel string (for example `'clients:getById'`) or the function name.

## 1.4 Terminal rules (non-interactive only)

ALLOWED:
- `node scripts/verify/gate.cjs <level> [--only=<name>]`
- `node scripts/verify/<file>.cjs [args]`
- `node scripts/run-in-electron-node.cjs <script.cjs> [args]`
- `node scripts/refactor/<file>.cjs [args]`
- `node --check <file>`
- `npx vite build`
- `npx vitest run [pattern]` (only after Step 10.2)
- `git status --short`, `git diff --stat`, `git add -A`, `git commit -m "<msg>"`, `git tag <name>` (new tags only), `git checkout -b <branch>`, `git restore <exact file path>` (only for files listed in the current step)

FORBIDDEN (they hang, open GUI windows, or destroy work):
- `npm run dev`, `npm start`, `npx electron .`, `electron .`, `vite` (dev server), anything with `--watch`
- `npm install` / `npm i` (except Step 10.2, exactly as written), `npm update`, `npm audit fix`
- `git push`, `git reset --hard`, `git clean`, `git checkout -- .`, `git stash`, `git rebase`, `git commit --amend`
- `rm -rf`, `del /s`, `Remove-Item -Recurse` (except inside the provided scripts)
- any command that asks a question or waits for input
- running the real application. All runtime checks use the harness in Section 4.

If a command runs longer than 180 seconds or prints a prompt, stop it and report.

Quoting rule: never write multi-line or quote-heavy `node -e "..."` commands (quoting differs between PowerShell and cmd). Create a `.cjs` file and run it instead.

## 1.5 Verification macros (every step's Verify line uses these)

| Macro | Exact command | Runs |
| :--- | :--- | :--- |
| `G-FAST` | `node scripts/verify/gate.cjs fast` | syntax check of all backend files, frozen-file hashes, layer rules, `npx vite build` |
| `G-MAIN` | `node scripts/verify/gate.cjs main` | G-FAST + IPC contract (82 channels) + ALL differential scenarios (old vs new) + channel coverage |
| `G-MAIN:<name>` | `node scripts/verify/gate.cjs main --only=<name>` | G-FAST + IPC contract + only scenarios whose file name starts with `<name>` (faster, used inside a phase) |
| `G-UI` | `node scripts/verify/gate.cjs ui` | G-FAST + all vitest differential UI tests (after Step 10.2) |
| `G-UI:<name>` | `node scripts/verify/gate.cjs ui --only=<name>` | G-FAST + vitest tests matching `<name>` |
| `G-ALL` | `node scripts/verify/gate.cjs all` | G-MAIN + G-UI |

Every gate ends by printing exactly `GATE PASSED <level>` and exits 0. Any other ending is a failure. A step is only complete when the gate printed `GATE PASSED`, because `npx vite build` runs inside every gate.

Phase exit gates always use the full `G-MAIN` (backend phases) or `G-UI` (frontend phases) without `--only`.

## 1.6 Failure policy and checkpoints

1. If a command fails, read the first error, fix ONLY your own mistake in files listed by the step, and re-run. Maximum **2 fix attempts**.
2. After 2 failed attempts: run `git restore <each file listed in the step that existed before>`, delete any new files the step created, print the report with `STATUS: FAILED`, and STOP. Do not try a different approach.
3. If a differential scenario fails, the diff output names the first mismatching path (for example `steps[12].result.value.remaining_debt: 150 != 100`). That path is your only clue: you changed behavior. Compare your new code with the `.baseline` original line by line.
4. `CHECKPOINT` lines: print the current FACTS section and the planned module map, then wait for the user.
5. Never "fix" a gate by editing a scenario, a golden file, a hash file, or the harness, unless the step is an `[A]` step that explicitly creates or extends that harness file.

## 1.7 Step recipes (referenced by steps)

### Backend recipes (CommonJS)

**R-REPO (add repository).** Repositories contain SQL only.
1. Open the step's `Read:` range in `.baseline/`. List every `db.prepare(...)` and `db.exec(...)` used by the handlers in that range.
2. Create `electron/repositories/<name>.repo.js` exporting `createXRepository(db)` that returns an object of methods. One method per distinct SQL statement (or per tightly coupled group inside one handler).
3. Copy each SQL string character for character. Keep placeholder style (`?` or `@name`) and bound-parameter order. Keep `.get()`, `.all()`, `.run()` exactly as used.
4. Call `db.prepare(...)` INSIDE the method at call time (never at factory time): tables may not exist yet when the factory runs.
5. Return the raw result of `.get()/.all()/.run()`. Do not map rows, compute anything, or check roles in a repository.
6. Add `module.exports = { createXRepository };`.
7. Verify with `node scripts/verify/shape.cjs <file> <factory> <method1,method2,...>` plus the step's gate.

**R-SERVICE (add service).** Services contain business rules, orchestration and transactions.
1. Create `electron/services/<name>.service.js` exporting `createXService(deps)` where `deps` is an object of repositories and adapters (`clock`, `events`, platform adapters). Never `require('electron')` or call `db.prepare` in a service (exception list lives in `docs/refactor/layers-enforced.json` and shrinks to empty by Phase 9).
2. Move the handler body logic verbatim: validations, calculations, role checks, `try/catch`, `console.*` calls, and the exact returned object shapes (`{ success: true, ... }` / `{ success: false, error: '...' }`). If the original handler **throws** (no try/catch), the service throws the same error.
3. Replace each `db.prepare(...)...` with the matching repository method call. Keep the same call order (order of reads and writes matters for ids and totals).
4. Multi-write operations that were inside `db.transaction(...)` stay in a transaction: use `withTransaction(db, fn)` from `electron/core/db/transaction.js` (identical semantics).
5. Method parameter order equals the original handler parameter order after `event`.
6. Time: where the original used `new Date()`, keep `new Date()` unless the step says to use `clock.now()` (default: keep).

**R-WIRE (wire one handler).**
1. In `electron/ipc/<x>.ipc.js` keep the line `ipcMain.handle('<channel>', async (event, ...params) => {` exactly as is (same params).
2. Replace ONLY the body with `return getContainer().services.<name>.<method>(<params in original order>);`.
3. Add (once per file) `const { getContainer } = require('../bootstrap/container');`.
4. Do not edit any other handler in the file in this step.
5. Run the step's gate. If it fails twice: `git restore electron/ipc/<x>.ipc.js` and report.

**R-CLEAN (remove dead code).** Run `node scripts/refactor/unused.cjs <file>`. It prints names declared but never used in that file. Delete only those declarations (and their `require` lines). Do not delete anything else. Re-run the gate.

### Frontend recipes (ESM, React 19)

**R-UI-API (route a call through the API facade).** Replace `window.electronAPI.<a>.<b>(...)` with `<a>Api.<b>(...)` imported from `src/services/api/<a>Api.js`. Keep optional chaining and argument lists exactly as they were. Do not add `await`, `try/catch` or `.then` that was not there.

**R-UI-MOVE (move an inner component).** When the God file already defines a component as a function (for example `function PackagesTab() {...}`), cut it verbatim into `src/features/<feature>/components/<Name>.jsx`, add `export default`, add the imports it needs (copy the needed lines from the original file header), and `import <Name> from '...'` in the original. Zero JSX edits.

**R-UI-JSX (extract a JSX region into a component).** Create `<Name>.jsx`. Copy the JSX region verbatim. Every free variable (state, handlers, computed values) becomes a prop with the SAME name. Keep every `className` string identical. Keep state and effects in the parent. Replace the region in the parent with `<Name prop1={prop1} ... />`.

**R-UI-HOOK (extract a hook).** Create `use<Name>.js`. Move the `useState`/`useRef`/`useEffect`/`useMemo`/`useCallback` calls and the handlers that belong to ONE concern, verbatim, in the same order. Keep dependency arrays identical. Return an object containing every value/handler the component still needs, with the same names. In the component: `const { a, b, c } = use<Name>(args);` at the position where the first moved hook was. NEVER put a hook call inside a condition or loop.

**R-UI-UTIL (extract a pure function).** Move a function with no React/DOM/API access verbatim into `utils/<name>.js` (named export). Import it back.

**R-UI-SHELL (final page shell).** The page file keeps only: imports, hook calls, derived values used by more than one child, and the top-level JSX composed of child components. Target: under 150 lines.

## 1.8 Guardrails file (create in Step 0.6 as `.agents/rules/refactoring-guardrails.md`, copy EXACTLY)

````markdown
# GYM PRO REFACTORING GUARDRAILS (READ BEFORE EVERY ACTION)

MISSION: behavior-preserving refactor of Gym Pro (Electron + React + SQLite). The app after your change must behave and look EXACTLY the same. Execute ONE step at a time from docs/refactor/REFACTORING_MASTER_PLAN.md. Nothing more.

PROHIBITIONS
1. No new features, no bug fixes, no renames, no reformatting, no "improvements".
2. Touch only files named in the current step. Everything else is off limits.
3. Never touch d:\Projects\gym-0 or the real %APPDATA% database.
4. Never change: IPC channel names, IPC return shapes, electron/preload.js, electron/package.json, window.electronAPI surface, DB table/column names, sessionStorage/localStorage keys, CSS classes, color values, bill/bill.html, bill/logo.png.
5. electron/ is CommonJS (require / module.exports). src/ is ESM (import / export). New Node scripts use the .cjs extension. Never mix.
6. Move code verbatim. Do not rewrite, simplify or reorder. Keep error message text and console text identical.
7. No new npm dependencies unless the step says so.
8. Do not write the characters U+2014 or U+2013 (long dashes) in any file.
9. Never invent paths, names or imports. If unclear: STOP and report STATUS: BLOCKED.

LAYERS (backend): ipc -> services -> repositories -> core/db. services may use domain, utils, integrations, printing, core. repositories: SQL only. domain: pure functions, no fs, no electron, no db, no Date.now(), no new Date() without arguments.
LAYERS (frontend): only src/services/api/* may contain window.electronAPI. features/*/components/* never import services/api. src/domain/* is pure.

TERMINAL (non-interactive only)
ALLOWED: node scripts/verify/*.cjs, node scripts/refactor/*.cjs, node scripts/run-in-electron-node.cjs <file>, node --check <file>, npx vite build, npx vitest run <pattern>, git status --short, git diff --stat, git add -A, git commit -m, git tag <new name>, git restore <exact file>.
FORBIDDEN: npm run dev, npm start, electron ., vite (dev server), --watch, npm install (except plan Step 10.2), git push, git reset --hard, git clean, git checkout -- ., git stash, rm -rf, del /s. Never run the real app. Never run a command that waits for input.

PROCEDURE PER STEP
1. Read the step. Read ONLY the files it names (original code is in .baseline/...).
2. Make exactly the described change.
3. Run the Verify command(s). Expected last line: GATE PASSED <level>.
4. On failure: fix only your own mistake, max 2 attempts, then git restore the step's files, delete new files from the step, report STATUS: FAILED, STOP.
5. On success: git add -A, git commit -m "<commit message from the step>", tick the box in the plan, append a line to docs/refactor/PROGRESS.md.
6. STOP at [H] steps and CHECKPOINT lines. Wait for the user.

FINAL REPORT FORMAT (print after every step)
STEP: <id>
STATUS: PASSED | FAILED | BLOCKED
FILES CREATED: <list>
FILES MODIFIED: <list>
COMMANDS AND RESULT: <one line each>
DEVIATIONS FROM PLAN: <none | exact description>
OPEN QUESTIONS: <none | list>
````

## 1.9 Report format and commit convention

Report format: exactly the block at the end of 1.8. Commit message format: `refactor(stage1): <step id> <short title>` (the step lists the exact message). One commit per step.

## 1.10 Scenario writing rules (used by Steps 0.19 to 0.33)

1. A scenario file lives in `scripts/verify/scenarios/<NN-name>.scenario.cjs` and exports either `async function (h)` or `{ seed(db, ctl), run: async function (h) }`.
2. The scenario calls handlers only through `h.call('<label>', '<channel>', ...args)`. The args MUST be exactly what `.baseline/electron/preload.js` passes for that method (read the preload line given in Section 2.3), and exactly what the handler destructures.
3. A scenario records errors too: if a handler returns `{ success: false }` or throws, that is recorded and compared. Cover both success and failure paths.
4. After each group of mutations, call `await h.dump('<label>')` to snapshot all tables (the harness normalizes timestamps, hashes, paths).
5. Never use random values or `Date.now()` in scenario inputs. Dates that must be relative to today are computed with the helper `h.day(offset)` (returns `YYYY-MM-DD` for today plus offset days).
6. Every scenario must pass `node scripts/verify/diff-ipc.cjs --only=<NN> --self` (baseline vs baseline) BEFORE it is committed. That proves it is deterministic.
7. Scenarios are append-only after Step 0.37. Later phases never edit them.

---
# SECTION 2: FROZEN CONTRACTS AND INVARIANTS (I1 to I12)

Everything in this section is **frozen** for all of Stage 1. A gate that detects a change here must fail.

## 2.1 Frozen files (SHA-256 recorded in Step 0.12, verified by every gate)

| File | Why frozen |
| :--- | :--- |
| `electron/preload.js` | Defines the whole renderer API surface (89 `invoke` calls, 5 `on` listeners). Stage 1 never edits it. |
| `electron/package.json` | `{ "type": "commonjs" }` keeps `electron/` CommonJS inside an ESM root. |
| `bill/bill.html`, `bill/logo.png` | Loaded by `print.ipc.js` into an off-screen `BrowserWindow`. |
| `src/index.css`, `tailwind.config.js`, `postcss.config.js` | Visual theme (see 2.7). |
| `vite.config.js`, `electron-builder.yml`, `index.html` | Build identity, port `5175`, installer settings. |
| `package.json` | Frozen except Step 10.2 (adds dev dependencies and one script). Hash is re-recorded in Step 10.2 only. |

## 2.2 The 82 IPC channels (frozen names, frozen return shapes)

Line numbers are in `.baseline/electron/ipc/<file>`. This list is copied verbatim into `docs/refactor/ipc-contract.json` in Step 0.12.

| File (LOC) | Channels |
| :--- | :--- |
| `alerts.ipc.js` (306) | `alerts:getExpiringSoon` L10, `alerts:getExpired` L50, `alerts:getCounts` L200, `alerts:getAll` L266, `notifications:getAll` L274, `notifications:getTodayBirthdays` L282 |
| `auth.ipc.js` (213) | `auth:checkOwnerExists` L11, `auth:setupOwner` L20, `auth:login` L42, `auth:verifyPin` L72, `auth:verifyCredentialsPin` L95, `auth:resetPassword` L122, `auth:getUsers` L161, `auth:createAdmin` L175 (owner check L177), `auth:deleteUser` L197 (owner check L199) |
| `backup.ipc.js` (1357) | `backup:exportFull` L538, `backup:restoreFull` L566, `backup:create` L594, `backup:restore` L618, `backup:getAutoBackupsList` L653, `backup:getBackupPath` L687, `backup:openBackupFolder` L700, `backup:retryPendingSync` L717, `backup:getBackupInfo` L721, `backup:getTelegramConfig` L742, `backup:saveTelegramConfig` L762, `backup:sendVerificationCode` L778, `backup:confirmVerificationCode` L837, `backup:disconnectTelegram` L874, `backup:testTelegram` L896, `system:openExternal` L955, `backup:exportClientsCsv` L967, `backup:exportFinancialsCsv` L1031, `backup:exportJson` L1101, `backup:importJson` L1135, `backup:factoryReset` L1327 |
| `bodyProgress.ipc.js` (50) | `bodyProgress:getByClient` L4, `bodyProgress:add` L18, `bodyProgress:delete` L42 |
| `clients.ipc.js` (998) | `clients:getAll` L153, `clients:getStats` L316, `clients:getById` L383, `clients:getPayments` L498, `clients:create` L514, `clients:update` L694, `clients:delete` L725 (owner check L731), `clients:uploadPhoto` L797, `clients:deletePhoto` L863, `clients:removePhoto` L871, `clients:getTodayBirthdays` L881, `clients:settleDebt` L921 |
| `expenses.ipc.js` (65) | `expenses:getAll` L20, `expenses:create` L36, `expenses:delete` L53 (owner check L55) |
| `packages.ipc.js` (113) | `packages:getAll` L4, `packages:getById` L13, `packages:create` L23 (owner L25), `packages:update` L40 (owner L42), `packages:toggleActive` L58 (owner L60), `packages:delete` L75 (owner L80) |
| `payments.ipc.js` (63) | `payments:getAll` L20, `payments:getByClient` L44 |
| `print.ipc.js` (186) | `print:receipt` L17 |
| `reports.ipc.js` (252) | `reports:getSummary` L42, `reports:getDashboardMetrics` L67, `reports:getClientDistribution` L126, `reports:getHistoricalMonthlyData` L155 |
| `settings.ipc.js` (62) | `settings:getWhatsAppTemplates` L28, `settings:saveWhatsAppTemplates` L43 |
| `shell.ipc.js` (16) | `shell:openExternal` L9 |
| `subscriptions.ipc.js` (840) | `subscriptions:create` L17, `subscriptions:renew` L117, `subscriptions:freeze` L225, `subscriptions:unfreeze` L318, `subscriptions:checkIn` L348, `checkin:create` L429, `subscriptions:getHistory` L444, `subscriptions:update` L467, `subscriptions:delete` L714 (owner check L723) |
| `updater.ipc.js` (31) | `updater:check` L5, `updater:download` L14, `updater:quitAndInstall` L23 |

Count check: alerts 4 + notifications 2 + auth 9 + backup 20 + system 1 + bodyProgress 3 + clients 12 + expenses 3 + packages 6 + payments 2 + print 1 + reports 4 + settings 2 + shell 1 + subscriptions 8 + checkin 1 + updater 3 = **82**.

Owner-only checks also live at: `backup.ipc.js` L541, 569, 597, 621, 969, 1033, 1103, 1137, 1329.

## 2.3 Preload surface (frozen, `electron/preload.js` is never edited)

`window.electronAPI` is exposed with `contextBridge.exposeInMainWorld`. 89 `ipcRenderer.invoke` calls map onto the 82 channels because of **aliases**. These aliases must keep working exactly:

| Alias (preload line) | Channel |
| :--- | :--- |
| `packages.deletePackage` L36 and `packages.delete` L37 | `packages:delete` |
| `clients.removePhoto` L48 and `clients.deletePhoto` L49 | `clients:removePhoto` / `clients:deletePhoto` (two different channels) |
| `getAllClients` L53 and `clients.getAll` L40 | `clients:getAll` |
| `createClient` L54 and `clients.create` L44 | `clients:create` |
| top-level `getAll` L56 and `getPlans` L58 | `packages:getAll` |
| top-level `settleDebt` L59 and `clients.settleDebt` L51 | `clients:settleDebt` |
| `subscriptions.delete` L68 and `subscriptions.void` L69 | `subscriptions:delete` |
| `checkin.create` L72 | `checkin:create` |
| `openExternalUrl` L8 | `shell:openExternal` |
| `system.openExternal` L164 | `system:openExternal` |
| `print.receipt` L127 | `print:receipt` |
| `settings.getWhatsAppTemplates` L160 / `saveWhatsAppTemplates` L161 | `settings:*WhatsAppTemplates` |
| `getPathForFile` (used at `ClientProfile.jsx` L842, L843) | local `webUtils` call, no channel |

Event listeners (preload L135 to L155): `onUpdateAvailable` -> `update-available`, `onDownloadProgress` -> `download-progress` (registered twice at L140 and L145), `onUpdateDownloaded` -> `update-downloaded`, `onError` -> `update-error`.

The exact namespace layout (which key holds which method) is recorded in `docs/refactor/FACTS.md` section F7 in Step 0.17. Because `preload.js` is frozen, F7 never changes.

## 2.4 Push events (main -> renderer), frozen payloads (`electron/main.js`)

| Event | Line | Payload |
| :--- | :--- | :--- |
| `checking-for-update` | L73 | none |
| `update-available` | L77 | `{ version: info.version, releaseNotes: info.releaseNotes }` |
| `update-not-available` | L81 | none |
| `download-progress` | L85 | `{ percent: progressObj.percent }` |
| `update-downloaded` | L89 | none |
| `update-error` | L93 | `err.message` |

## 2.5 RBAC (frozen). Exactly two roles: `owner` and `reception`

1. DB: `role TEXT NOT NULL CHECK(role IN ('owner','reception'))`. No other string may exist (`coach`, `admin`, `staff` are forbidden).
2. **Single primary owner = `id = 1`** (the first user: `ORDER BY id ASC LIMIT 1`). Every other user is `reception`. Enforced at DB boot (`UPDATE users SET role='owner' WHERE id=(SELECT id FROM users ORDER BY id ASC LIMIT 1)` and `UPDATE users SET role='reception' WHERE id != (SELECT id FROM users ORDER BY id ASC LIMIT 1)`), in `auth:createAdmin`, and in `AuthContext.jsx` memory normalization (`id === 1` -> owner, otherwise reception).
3. Universal UI check: `const isOwner = user?.role?.toLowerCase() === 'owner';`
4. Backend owner-only capabilities (deny `reception`): subscription delete/void; client delete; expense delete; package create/update/toggle/delete; backup export/restore/CSV/JSON import/export/factory reset; user create/delete (see line list in 2.2).
5. Frontend shield for `reception` (`!isOwner`):
   - Dashboard: `TODAY'S REVENUE` hidden, `ACTIVE` KPI hidden, `RECENT ACTIVITY` hidden and the payments fetch skipped, `EXPIRING SOON` table `col-span-full`, `DEBTS` card shows member count only (no `EGP` total). (If the audit's Dashboard has different widget names, FACTS F13 records the real ones and the diff test uses those.)
   - Clients: `ACTIVE` filter tab hidden; a cached `active` tab in `sessionStorage` resets to `all`; `DEBTS` hides the `EGP` sum.
   - ClientProfile: delete subscription and delete client buttons hidden.
   - `Sidebar.jsx`: `Reports` and `Settings` items hidden when `user.role !== 'owner'`. `Reports` route guarded by `OwnerRoute`.
   - Settings > Staff table: only `id === 1` shows `Protected`; all other users show action buttons.

## 2.6 Database and startup pipeline (frozen)

Engine: `better-sqlite3`, WAL mode, file `path.join(app.getPath('userData'), 'gym-pro.db')`.

Entities (14): `users`, `users_v2` (migration temp), `packages`, `clients`, `subscriptions`, `subscriptions_v2` (migration temp), `payments`, `transactions`, `body_progress`, `expenses`, `alerts`, `settings`, `checkins`, and `VIEW plans` (compat view over `packages`: `SELECT id, title as name, title, default_price as price, default_price, duration_days, is_active, created_at FROM packages`). Full DDL: `docs/refactor/CODEBASE_AUDIT_REPORT.md` section 5.

Startup pipeline (order is frozen; the real call order and file split between `electron/db.js` and `electron/schema.js` is recorded in FACTS F4, Step 0.16):

| # | Step | Behavior that must stay identical |
| :--- | :--- | :--- |
| 1 | Legacy status normalization | `'OVERDUE'` -> `'expired'` in `subscriptions` and `clients` |
| 2 | `users_v2` migration | if the `users` constraint contains legacy `'admin'`, rebuild with `CHECK(role IN ('owner','reception'))` and copy accounts |
| 3 | Single-owner enforcement | the two `UPDATE users SET role` statements in 2.5 |
| 4 | `ensureSchemaIntegrity()` | `ALTER TABLE ... ADD COLUMN` inside try/catch for subscriptions, clients, transactions, users columns |
| 5 | `VIEW plans` | `CREATE VIEW IF NOT EXISTS plans ...` |
| 6 | `subscriptions_v2` rebuild | drop NOT NULL on `start_date` and `end_date` (deferred activation) |
| 7 | `sanitizeClientCodes()` | clients without `client_code` get `AG-0001`, `AG-0002`, ... |
| 8 | Default package seeding | if `packages` is empty: `1 Month (200 EGP)`, `3 Months (500 EGP)`, `Annual (1500 EGP)` |
| 9 | `syncAllSubscriptionStatuses()` | timed freezes whose date arrived auto-unfreeze and shift `end_date` by the frozen days; active subscriptions past `end_date` become `expired` |

## 2.7 Visual theme, UX and build constants (frozen)

- Deep Neutral Charcoal palette, no blue/navy/slate tint: canvas `#111111`; primary surfaces `#161717`; elevated `#1D1F1F` and `#202222`; inputs/hover `#242626` and `#2A2C2C`; borders `#2A2C2C` and `#323535`; accent Neon Volt Lime `#CCFF00`; semantic: emerald (Active), amber (Frozen/Expiring), crimson/rose (Expired/Debts).
- Vite dev port `5175`. App id `com.gympro.desktop`. Version `1.0.0`.
- `sessionStorage` key `dashboardScrollY` (Dashboard scroll restore). The cached Clients filter-tab key, the AuthContext user key, and every other storage key are recorded in FACTS F12 (Step 10.1) and become frozen from then on.
- Telegram backup rule: automated backup every 24h; if offline, backups queue locally; when online returns, ONLY the single newest backup file is sent.
- Thermal receipt: `print:receipt` loads `bill/bill.html` and embeds `bill/logo.png` as a Base64 data URI in an off-screen `BrowserWindow`. Path resolution must work in dev and in the packaged installer (FACTS F8).

## 2.8 Invariants I1 to I12 (machine-checked)

| ID | Invariant | Oracle (how it is verified) | Verified by |
| :--- | :--- | :--- | :--- |
| I1 | Only roles `owner` and `reception` exist | Scenario `01-legacy-startup` seeds users with `admin`, `coach`, `owner` roles into a legacy `users` table; after boot only the two roles exist | `G-MAIN` (diff + dump) |
| I2 | Only `id = 1` is owner | Same scenario plus `02-auth` `createAdmin` always yields `reception` | `G-MAIN` |
| I3 | Backend owner-only gates deny `reception` | Scenario `15-rbac-reception` calls every owner-only channel as reception and as owner; results must equal baseline | `G-MAIN` |
| I4 | Reception financial shield (Dashboard, Clients) | vitest DOM diff tests, role = reception, baseline vs current | `G-UI` |
| I5 | Navigation and staff protection (Sidebar, `OwnerRoute`, Staff `Protected`, ClientProfile delete hidden) | vitest DOM diff tests | `G-UI` |
| I6 | Scroll, filter, session memory keys | vitest tests assert `sessionStorage` reads/writes and restored scroll, baseline vs current | `G-UI` |
| I7 | IPC and preload contract (82 channels, aliases, 6 push events) | `ipc-contract.cjs` + hash of `preload.js` + scenario `14-updater-events` | `G-MAIN` |
| I8 | Schema and startup pipeline identical | `00-boot` and `01-legacy-startup` dump `sqlite_master` and every table after boot; diff old vs new | `G-MAIN` |
| I9 | Subscription, freeze, debt math identical | Scenarios `05-` and `06-` (many input combinations) diff old vs new | `G-MAIN` |
| I10 | Receipt output identical and assets resolve | Scenario `10-print` compares the `BrowserWindow` call log (HTML/JS injected, `loadFile` path); hashes of `bill/*`; packaged-path unit check in Step 7.2 | `G-MAIN` |
| I11 | Backup, Telegram single-latest queue, updater events | Scenarios `11-`, `12-`, `13-`, `14-` (network is faked, uploads are recorded and compared) | `G-MAIN` |
| I12 | Theme and module system frozen | `frozen-hashes.cjs` (CSS, tailwind, `electron/package.json`, `vite.config.js`) | every gate |

---
# SECTION 3: COMPLETE TARGET DIRECTORY TREE

Legend: `(F)` frozen, never edited. `(K)` kept in place, only thin edits. `(N)` new file. `(T)` temporary shim, deleted in Phase 16.

## 3.1 Backend (`electron/`, CommonJS)

```text
electron/
  package.json                      (F) {"type":"commonjs"}
  preload.js                        (F) renderer API surface
  main.js                           (K) bootstrap only (target <= 60 lines): calls bootstrap/*
  db.js                             (K) facade: opens DB through core/db/connection.js, same exports as today
  schema.js                         (K) facade: initSchema() calls core/db/startupPipeline.js, same export
  utils/dateFormat.js               (K) pure date helpers (73 LOC), allowed to be imported by domain and services

  bootstrap/                        composition and process lifecycle (the only place that wires things)
    container.js                (N) lazy composition root: getContainer() -> { db, clock, events, platform, repos, services }
    createWindow.js             (N) BrowserWindow creation (dev URL http://localhost:5175 vs packaged file)
    updaterEvents.js            (N) the 6 webContents.send push events (names and payloads frozen, 2.4)
    registerIpc.js              (N) requires the 14 ipc modules in the same order as main.js does today
    startupGates.js             (N) Stage 2 seam: ordered list of async gates, empty in Stage 1
  core/                             infrastructure, no business rules
    clock.js                    (N) now(), nowIso(), today() (single time source; Stage 2 swaps in monotonic clock)
    events.js                   (N) tiny EventEmitter bus: 'app:launched', 'backup:dispatched' (no listeners in Stage 1)
    paths.js                    (N) userData dir and DB path (uses electron app.getPath)
    resourcePaths.js            (N) resolves bill/bill.html and bill/logo.png in dev and packaged builds
    platform/electronPlatform.js(N) adapter: dialog, shell, app paths for services (so services never require electron)
    db/
      connection.js             (N) opens better-sqlite3, WAL pragma, exact options as today
      transaction.js            (N) withTransaction(db, fn) + beforeCommit hook list (empty in Stage 1)
      startupPipeline.js        (N) runs the 9 startup steps in the frozen order (2.6)
      schema/tables.js          (N) CREATE TABLE statements in original order (DDL moved verbatim)
      migrations/
        001-legacy-status.js    (N) OVERDUE -> expired
        002-users-v2.js         (N) users_v2 rebuild
        003-single-owner.js     (N) id=1 owner, others reception
        004-schema-integrity.js (N) ensureSchemaIntegrity ALTER TABLE list
        005-plans-view.js       (N) VIEW plans
        006-subscriptions-v2.js (N) relax NOT NULL on dates
        007-client-codes.js     (N) sanitizeClientCodes (AG-0001)
        008-seed-packages.js    (N) default packages seeding
  domain/                           PURE functions. No fs, no electron, no db, no Date.now(), no new Date()
    roles.js                    (N) ROLES, PRIMARY_OWNER_ID = 1, normalizeRole(user), isOwnerRole(role)
    permissions.js              (N) canDeleteSubscription(role), canDeleteClient, canDeleteExpense, canManagePackages, canManageBackups, canManageUsers
    money.js                    (N) debt, remaining balance, partial payment math
    subscriptionRules.js        (N) renewal dates, timed/indefinite freeze math, unfreeze shift, status derivation
    clientCode.js               (N) client code formatting (AG-####)
    alertRules.js               (N) expiring-soon thresholds, birthday matching
  repositories/                     SQL ONLY. Each exports createXRepository(db)
    users.repo.js  clients.repo.js  packages.repo.js  subscriptions.repo.js
    payments.repo.js  bodyProgress.repo.js  expenses.repo.js  alerts.repo.js
    reports.repo.js  appSettings.repo.js  backupData.repo.js  checkins.repo.js
  services/                         business rules, orchestration, transactions. Each exports createXService(deps)
    auth.service.js  clients.service.js  packages.service.js  payments.service.js
    expenses.service.js  bodyProgress.service.js  settings.service.js
    subscriptions.service.js  subscriptionSync.service.js  alerts.service.js  reports.service.js
    receipt.service.js
    backup/
      backupPaths.js            (N) backup folder resolution
      zipBackup.service.js      (N) adm-zip create, restore, exportFull, restoreFull
      autoBackup.service.js     (N) 24h automatic backup logic
      backupScheduler.js        (N) timer start/stop (emits 'backup:dispatched')
      telegramQueue.service.js  (N) offline queue, single-newest rule
      telegramConfig.service.js (N) config save/test/verification code/disconnect
      exportCsv.service.js      (N) clients and financials CSV
      jsonData.service.js       (N) exportJson / importJson
      factoryReset.service.js   (N) factory reset
  integrations/
    telegram/telegramHttp.js    (N) https multipart upload and JSON calls only
    fs/photoStorage.js          (N) client photo file save/delete/path
  printing/
    receiptTemplate.js          (N) pure: (templateHtml, receiptData, logoDataUri) -> html string
    printWindow.js              (N) off-screen BrowserWindow + print call
    brandingProvider.js         (N) returns today's hardcoded branding values (Stage 2 seam)
  ipc/                              THIN adapters, same 14 file names, same channel strings
    alerts.ipc.js  auth.ipc.js  backup.ipc.js  bodyProgress.ipc.js  clients.ipc.js
    expenses.ipc.js  packages.ipc.js  payments.ipc.js  print.ipc.js  reports.ipc.js
    settings.ipc.js  shell.ipc.js  subscriptions.ipc.js  updater.ipc.js
```

**Backend dependency rules (enforced by `layers.cjs`, Section 4.8):**

| Layer | May import | Must NOT |
| :--- | :--- | :--- |
| `ipc` | `bootstrap/container`, `services`, `utils`, `electron` | SQL, `better-sqlite3`, business rules |
| `services` | `repositories`, `domain`, `utils`, `integrations`, `printing`, `core` (not `core/db/*` except `transaction.js`) | `electron`, `.prepare(`, `.exec(` |
| `repositories` | `core/db` only | `electron`, `fs`, role checks, calculations |
| `domain` | `domain`, `utils` | `fs`, `electron`, `better-sqlite3`, `Date.now()`, `new Date()` with no arguments |
| `integrations` | `core`, `utils` | `electron`, SQL |
| `printing` | `domain`, `core`, `utils`, `electron` | SQL |
| `core` | `core`, `utils`, `electron` | `services`, `repositories` |
| `bootstrap` | everything | n/a |

## 3.2 Where each old file goes

| Old file (LOC) | After refactor |
| :--- | :--- |
| `electron/db.js` (294) | facade (about 40 lines) + `core/db/*`, `core/db/migrations/*` |
| `electron/schema.js` (358) | facade + `core/db/schema/tables.js` + migrations 004 to 008 |
| `electron/main.js` (137) | `bootstrap/createWindow.js`, `updaterEvents.js`, `registerIpc.js` |
| `ipc/backup.ipc.js` (1,357) | `services/backup/*`, `integrations/telegram/*`, `repositories/backupData.repo.js`; ipc file under 120 lines |
| `ipc/clients.ipc.js` (998) | `clients.repo.js`, `clients.service.js`, `integrations/fs/photoStorage.js`, `domain/money.js`, `domain/clientCode.js` |
| `ipc/subscriptions.ipc.js` (840) | `subscriptions.repo.js`, `checkins.repo.js`, `subscriptions.service.js`, `domain/subscriptionRules.js`, `domain/money.js` |
| `ipc/alerts.ipc.js` (306) | `alerts.repo.js`, `alerts.service.js`, `domain/alertRules.js` |
| `ipc/reports.ipc.js` (252) | `reports.repo.js`, `reports.service.js` |
| `ipc/auth.ipc.js` (213) | `users.repo.js`, `auth.service.js`, `domain/roles.js`, `domain/permissions.js` |
| `ipc/print.ipc.js` (186) | `printing/*`, `receipt.service.js`, `core/resourcePaths.js` |
| `ipc/packages`, `expenses`, `payments`, `settings`, `bodyProgress` | one repo + one service each |
| `ipc/shell.ipc.js` (16), `ipc/updater.ipc.js` (31) | unchanged (already thin) |

## 3.3 Frontend (`src/`, ESM, React 19)

```text
src/
  main.jsx  index.css (F)  data/changelog.js (K)
  App.jsx                           (K) routes only (target <= 90 lines)
  app/
    guards/ProtectedRoute.jsx   (N) moved from App.jsx verbatim
    guards/OwnerRoute.jsx       (N) moved from App.jsx verbatim
    AppGate.jsx                 (N) pass-through wrapper (Stage 2 license gate seam)
    SetupGate.jsx               (N) owner-exists check (App.jsx L52) moved verbatim
  context/AuthContext.jsx           (K) uses domain/roles.js, same behavior
  domain/                           PURE, no React, no window
    roles.js                    (N) isOwner(user), normalizeRole(user) (parity-tested with electron/domain/roles.js)
    money.js                    (N) pure debt/total sums used by Clients and Dashboard
    clientStatus.js             (N) status badge/derivation helpers (if they exist inline)
  services/api/                     THE ONLY files allowed to contain window.electronAPI
    index.js                    (N) re-exports all
    authApi.js clientsApi.js packagesApi.js subscriptionsApi.js checkinApi.js paymentsApi.js
    bodyProgressApi.js expensesApi.js alertsApi.js notificationsApi.js reportsApi.js backupApi.js
    printApi.js updaterApi.js settingsApi.js systemApi.js
  hooks/                            shared hooks (only when 2+ pages share identical code)
    useDebouncedValue.js  useSessionState.js  useScrollRestoration.js
  shared/ui/                        KpiCard.jsx StatusBadge.jsx Modal.jsx ConfirmDialog.jsx (only if the markup exists identically in 2+ places)
  components/                       existing shared components stay where they are
    CheckInModal.jsx  DateInput.jsx  HistoricalArchive.jsx (moved in Phase 15)  UpdateNotification.jsx
    common/WhatsAppButton.jsx  modals/SettleDebtModal.jsx  modals/WhatsNewModal.jsx
    layout/AppShell.jsx  layout/Sidebar.jsx  layout/TopNav.jsx
  utils/  dateFormat.js (K)  whatsapp.js (K, API calls via facade)  changelog.js (K, data)
  features/
    dashboard/   DashboardPage.jsx (shell)  hooks/useDashboardData.js  utils/dashboardMetrics.js
                 components/  (from the real regions found by recon: metric cards, quick check-in modal, expiring table, expired table, revenue widget, birthdays)
    clients/     ClientsPage.jsx  hooks/useClientsList.js  hooks/useClientFilters.js  utils/clientFilters.js
                 components/  KpiFilterTabs  ClientsTable  AddClientModal  EditClientModal  DeleteClientDialog (names finalized by recon)
    client-profile/  ClientProfilePage.jsx  hooks/useClientProfile.js
                 components/  ProfileHeader  PhotoPanel  ProfileInfoForm  SubscriptionHistory  SubscriptionActions (renew/freeze/unfreeze/edit/delete)  PaymentsPanel  BodyProgressPanel
    settings/    SettingsPage.jsx (tab shell)
                 staff/ StaffTab  StaffTable  AddStaffModal  useStaff
                 packages/ PackagesTab  PackageFormModal  usePackages
                 whatsapp/ WhatsAppTab  useTemplates
                 backup/ BackupTab  LocalBackups  TelegramPanel  DataExport  DangerZone  useBackup  useTelegram
    reports/     ReportsPage.jsx  components/ (charts, ExpensesPanel, HistoricalArchive)  hooks/useReports.js
    auth/        LoginPage.jsx  SetupWizardPage.jsx
  pages/                            (T) one-line re-export shims (Dashboard.jsx, Clients.jsx, ClientProfile.jsx, Settings.jsx, Reports.jsx, Login.jsx, SetupWizard.jsx), deleted in Phase 16
  __tests__/                        vitest differential tests (Phase 10 onward)
    setup.js  helpers/  diff/
```

**Frontend rules (enforced by `layers.cjs`):**
1. `window.electronAPI` appears only under `src/services/api/`.
2. Files under `src/features/*/components/` never import `services/api` (they receive props).
3. `src/domain/**` imports nothing from React, `window`, or `services`.
4. At Phase 16 no source file exceeds 300 lines (data file `utils/changelog.js` is exempt).

---
# SECTION 4: DETERMINISTIC VERIFICATION HARNESS SPECIFICATION

## 4.0 Design (read this once)

The app has no tests, and the real app cannot be run by Antigravity (GUI, hangs). So the harness boots the REAL `electron/main.js` inside plain Node with a **fake `electron` module**, a temp `userData` folder, and a **fake network**. It then fires real IPC handlers through the registry that `ipcMain.handle` fills. Because it boots `main.js`, it is independent of how the code is organized internally: the same scenario runs unchanged against the baseline code (`.baseline/electron`) and against the refactored code (`electron/`).

```text
scenario file (calls IPC channels with fixed inputs)
        |                                   |
  run against .baseline/            run against electron/
        |                                   |
   out-base.json                       out-cur.json
              \                       /
               normalize (timestamps, hashes, temp paths) and DIFF
                              |
                 identical => behavior preserved
```

What is recorded per scenario: every handler result (success and error), a full dump of every SQLite table and `sqlite_master`, the list of files created in `userData`, every `BrowserWindow`/`webContents`/`dialog`/`shell` call (this captures printed receipt HTML and the 6 push events), every fake network request (this captures Telegram uploads), and every `console.*` line.

Native module note: `better-sqlite3` is compiled for Electron's Node ABI. The runner `scripts/run-in-electron-node.cjs` executes scripts with the Electron binary in `ELECTRON_RUN_AS_NODE=1` mode, so plain `node` ABI mismatches never occur. Any script that touches SQLite or boots `main.js` MUST be started through this runner (`diff-ipc.cjs` and `gate.cjs` do it for you).

All files below are created in Phase 0 exactly as written. Do not "improve" them.

## 4.1 `scripts/run-in-electron-node.cjs`

```js
'use strict';
// Runs a script with the Electron binary acting as plain Node (same ABI as better-sqlite3).
const { spawnSync } = require('child_process');
const electronBinary = require('electron'); // in plain Node this is the path to electron.exe
const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('usage: node scripts/run-in-electron-node.cjs <script.cjs> [args...]');
  process.exit(2);
}
const env = Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' });
const r = spawnSync(electronBinary, args, { stdio: 'inherit', env, windowsHide: true });
if (r.error) {
  console.error(r.error.message);
  process.exit(1);
}
process.exit(r.status === null ? 1 : r.status);
```

## 4.2 Small utilities

`scripts/verify/electron-node-smoke.cjs` (run through the runner; proves SQLite loads):

```js
'use strict';
const Database = require('better-sqlite3');
const db = new Database(':memory:');
const row = db.prepare('SELECT 1 AS one').get();
if (row.one !== 1) process.exit(1);
console.log('OK electron-node ' + process.versions.electron);
```

`scripts/verify/exists.cjs`:

```js
'use strict';
const fs = require('fs');
const paths = process.argv.slice(2);
const missing = paths.filter((p) => !fs.existsSync(p));
if (missing.length) {
  console.error('MISSING: ' + missing.join(', '));
  process.exit(1);
}
console.log('OK exists ' + paths.length);
```

`scripts/verify/no-secrets.cjs`:

```js
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const skip = new Set(['node_modules', '.git', '.baseline', 'dist', 'release', 'out']);
const patterns = [/ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /gho_[A-Za-z0-9]{20,}/];
const hits = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!/\.(js|cjs|mjs|jsx|json|md|yml|yaml|ps1|html|txt|env)$/i.test(e.name)) continue;
    const text = fs.readFileSync(p, 'utf8');
    for (const re of patterns) if (re.test(text)) hits.push(path.relative(root, p));
  }
}
walk(root);
if (hits.length) {
  console.error('SECRET FOUND IN: ' + Array.from(new Set(hits)).join(', '));
  process.exit(1);
}
console.log('OK no-secrets');
```

`scripts/verify/shape.cjs` (checks that a repository or service factory exposes the expected method names; semantics are verified by scenarios when wired):

```js
'use strict';
// usage: node scripts/verify/shape.cjs <file> <factoryName> <method1,method2,...>
const path = require('path');
const [file, factory, methods] = process.argv.slice(2);
const mod = require(path.resolve(file));
if (typeof mod[factory] !== 'function') {
  console.error('FACTORY MISSING: ' + factory);
  process.exit(1);
}
const stmt = { all: () => [], get: () => undefined, run: () => ({ changes: 0, lastInsertRowid: 0 }), iterate: () => [] };
const fakeDb = { prepare: () => stmt, exec: () => {}, transaction: (fn) => fn, pragma: () => [] };
function deep() {
  return new Proxy(function () {}, {
    get: (t, p) => (typeof p === 'symbol' ? undefined : deep()),
    apply: () => deep(),
  });
}
const arg = new Proxy(fakeDb, { get: (t, p) => (p in t ? t[p] : deep()) });
const obj = mod[factory](arg);
const want = (methods || '').split(',').filter(Boolean);
const missing = want.filter((m) => typeof obj[m] !== 'function');
if (missing.length) {
  console.error('METHODS MISSING: ' + missing.join(','));
  process.exit(1);
}
console.log('OK shape ' + path.basename(file) + ' (' + want.length + ' methods)');
```

`scripts/verify/no-long-dash.cjs` (the user's no-em-dash rule, made mechanical; moved code keeps its original characters, so the TOTAL count in `electron/` + `src/` may never exceed the baseline total, and every other file must contain zero):

```js
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const re = /[\u2013\u2014]/g;
function files(dir, exts, acc) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') files(p, exts, acc); }
    else if (exts.test(e.name)) acc.push(p);
  }
  return acc;
}
function count(list) {
  let n = 0;
  for (const f of list) { const m = fs.readFileSync(f, 'utf8').match(re); if (m) n += m.length; }
  return n;
}
const code = /\.(js|cjs|jsx|json)$/;
const cur = count(files(path.join(root, 'electron'), code, []).concat(files(path.join(root, 'src'), code, [])));
const baseDir = path.join(root, '.baseline');
const base = count(files(path.join(baseDir, 'electron'), code, []).concat(files(path.join(baseDir, 'src'), code, [])));
const strict = []
  .concat(files(path.join(root, 'scripts', 'verify'), /\.cjs$/, []))
  .concat(files(path.join(root, 'scripts', 'refactor'), /\.cjs$/, []))
  .concat(files(path.join(root, '.agents'), /\.md$/, []))
  .concat(files(path.join(root, 'docs', 'refactor'), /(FACTS|PROGRESS|SMOKE-CHECKLIST|ARCHITECTURE|STAGE2-GUIDE|REFACTORING_MASTER_PLAN)\.md$/, []));
const bad = strict.filter((f) => re.test(fs.readFileSync(f, 'utf8')));
re.lastIndex = 0;
if (fs.existsSync(baseDir) && cur > base) {
  console.error('LONG DASH COUNT INCREASED: baseline ' + base + ', now ' + cur);
  process.exit(1);
}
if (bad.length) {
  console.error('LONG DASH IN: ' + bad.map((f) => path.relative(root, f)).join(', '));
  process.exit(1);
}
console.log('OK no-long-dash');
```

Note: when this plan itself is saved into `docs/refactor/REFACTORING_MASTER_PLAN.md` it contains no long dashes, so it passes the strict check.

## 4.3 `scripts/refactor/snapshot-baseline.cjs` (creates `.baseline/` from the git tag)

```js
'use strict';
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');
const dest = path.join(repo, '.baseline');
fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });
execSync('git archive --format=tar --output=.baseline/baseline.tar pre-refactor-baseline electron bill src public package.json', { cwd: repo, stdio: 'inherit' });
execSync('tar -xf baseline.tar', { cwd: dest, stdio: 'inherit' });
fs.rmSync(path.join(dest, 'baseline.tar'));
console.log('OK baseline extracted to .baseline');
```

## 4.4 Harness core files (`scripts/verify/harness/`)

### `fakeElectron.cjs`

```js
'use strict';
// Fake "electron" + "electron-updater" + fake network so electron/main.js boots in plain Node.
const Module = require('module');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { EventEmitter } = require('events');

function jsonSafe(v) {
  return JSON.parse(JSON.stringify(v === undefined ? null : v, (k, x) => {
    if (typeof x === 'function') return '[function]';
    if (typeof x === 'bigint') return String(x);
    if (x instanceof Error) return 'Error: ' + x.message;
    if (x && x.type === 'Buffer' && Array.isArray(x.data)) return '[buffer:' + x.data.length + ']';
    return x;
  }));
}

function loose(target, onMissing) {
  return new Proxy(target, {
    get(t, p, r) {
      if (p in t) return Reflect.get(t, p, r);
      if (typeof p === 'symbol' || p === 'then' || p === 'toJSON') return undefined;
      return onMissing(String(p));
    },
  });
}

function install(opts) {
  const root = opts.root;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gympro-verify-'));
  const userData = path.join(tmp, 'userData');
  fs.mkdirSync(userData, { recursive: true });
  const ctl = {
    root, tmp, userData,
    dbPath: path.join(userData, 'gym-pro.db'),
    handlers: new Map(), onChannels: [], invoked: new Set(),
    callLog: [], netLog: [], windows: [], unhandled: [],
    dialog: { save: [], open: [], message: [] },
    net: { offline: false, handler: null },
  };
  const log = (name, args) => { ctl.callLog.push({ call: name, args: jsonSafe(args) }); };
  const noop = (name) => (...a) => { log(name, a); };

  function hole(name) {
    return new Proxy(function () {}, {
      get(_t, p) { if (typeof p === 'symbol' || p === 'then' || p === 'toJSON') return undefined; return hole(name + '.' + String(p)); },
      apply(_t, _this, args) { log(name, args); return hole(name + '()'); },
      construct(_t, args) { log('new ' + name, args); return hole(name + '#'); },
    });
  }

  // ---- app
  const appEvents = new EventEmitter();
  const appBase = {
    getPath(name) { return name === 'userData' ? userData : path.join(tmp, String(name)); },
    getName() { return 'gym-pro'; },
    getVersion() { return require(path.join(root, 'package.json')).version; },
    getAppPath() { return root; },
    isPackaged: false,
    isReady() { return true; },
    whenReady() { return Promise.resolve(); },
    requestSingleInstanceLock() { return true; },
    on(evt, fn) { appEvents.on(evt, fn); if (evt === 'ready') setImmediate(fn); return this; },
    once(evt, fn) { appEvents.once(evt, fn); if (evt === 'ready') setImmediate(fn); return this; },
    quit() { log('app.quit', []); },
    exit() { log('app.exit', []); },
  };
  const app = loose(appBase, (p) => noop('app.' + p));

  // ---- windows
  function makeWebContents(label) {
    const wc = new EventEmitter();
    Object.assign(wc, {
      send: (...a) => log(label + '.send', a),
      executeJavaScript: (...a) => { log(label + '.executeJavaScript', a); return Promise.resolve(undefined); },
      print: (o, cb) => { log(label + '.print', [o]); if (typeof cb === 'function') setImmediate(() => cb(true, '')); },
      printToPDF: (...a) => { log(label + '.printToPDF', a); return Promise.resolve(Buffer.from('PDF')); },
      insertCSS: (...a) => { log(label + '.insertCSS', a); return Promise.resolve('css'); },
      getPrintersAsync: () => Promise.resolve([]),
      getPrinters: () => [],
      isDestroyed: () => false,
    });
    return loose(wc, (p) => noop(label + '.' + p));
  }
  let winSeq = 0;
  class BrowserWindow extends EventEmitter {
    constructor(options) {
      super();
      this._label = 'win' + (++winSeq);
      log(this._label + '.new', [options]);
      this.webContents = makeWebContents(this._label + '.webContents');
      ctl.windows.push(this);
      return loose(this, (p) => noop(this._label + '.' + p));
    }
    loadFile(f, o) { log(this._label + '.loadFile', [f, o]); setImmediate(() => this.webContents.emit('did-finish-load')); return Promise.resolve(); }
    loadURL(u, o) { log(this._label + '.loadURL', [u, o]); setImmediate(() => this.webContents.emit('did-finish-load')); return Promise.resolve(); }
    isDestroyed() { return false; }
    isMinimized() { return false; }
    close() { log(this._label + '.close', []); this.emit('closed'); }
    destroy() { log(this._label + '.destroy', []); }
  }
  BrowserWindow.getAllWindows = () => ctl.windows;
  BrowserWindow.fromWebContents = () => ctl.windows[0] || null;

  // ---- ipc, dialog, shell
  const ipcMain = {
    handle(ch, fn) { if (ctl.handlers.has(ch)) throw new Error('Attempted to register a second handler for ' + ch); ctl.handlers.set(ch, fn); },
    handleOnce(ch, fn) { ctl.handlers.set(ch, fn); },
    removeHandler(ch) { ctl.handlers.delete(ch); },
    on(ch) { ctl.onChannels.push(ch); },
    once(ch) { ctl.onChannels.push(ch); },
    removeAllListeners() {},
  };
  const dialog = {
    showSaveDialog: async (...a) => { log('dialog.showSaveDialog', a.filter((x) => !(x instanceof EventEmitter))); const p = ctl.dialog.save.shift(); return p ? { canceled: false, filePath: p } : { canceled: true }; },
    showOpenDialog: async (...a) => { log('dialog.showOpenDialog', a.filter((x) => !(x instanceof EventEmitter))); const p = ctl.dialog.open.shift(); return p ? { canceled: false, filePaths: [p] } : { canceled: true, filePaths: [] }; },
    showMessageBox: async (...a) => { log('dialog.showMessageBox', a.filter((x) => !(x instanceof EventEmitter))); return { response: ctl.dialog.message.length ? ctl.dialog.message.shift() : 0, checkboxChecked: false }; },
    showErrorBox: (...a) => log('dialog.showErrorBox', a),
  };
  const shell = {
    openExternal: async (...a) => { log('shell.openExternal', a); },
    openPath: async (...a) => { log('shell.openPath', a); return ''; },
    showItemInFolder: (...a) => log('shell.showItemInFolder', a),
  };

  // ---- network (offline switch + recorded requests)
  function offlineError(host) { return Object.assign(new Error('getaddrinfo ENOTFOUND ' + (host || 'host')), { code: 'ENOTFOUND' }); }
  function makeRequest(kind, args) {
    let url = null; let options = {}; let cb = null;
    for (const x of args) {
      if (typeof x === 'string' || x instanceof URL) url = x;
      else if (typeof x === 'function') cb = x;
      else if (x && typeof x === 'object') options = x;
    }
    const req = new EventEmitter();
    const chunks = [];
    const entry = { kind, url: url ? String(url) : null, method: options.method || 'GET', host: options.hostname || options.host || null, path: options.path || null, headers: Object.keys(options.headers || {}).sort() };
    ctl.netLog.push(entry);
    req.write = (c) => { chunks.push(Buffer.from(c)); return true; };
    req.setTimeout = () => req; req.setHeader = () => {}; req.destroy = () => {}; req.abort = () => {};
    req.end = (c) => {
      if (c) chunks.push(Buffer.from(c));
      entry.bodyHead = Buffer.concat(chunks).toString('latin1').slice(0, 400).replace(/[^\x20-\x7e\r\n]/g, '?').replace(/\?{2,}/g, '?');
      setImmediate(() => {
        if (ctl.net.offline) { req.emit('error', offlineError(entry.host)); return; }
        const r = ctl.net.handler ? ctl.net.handler(entry) : { status: 200, body: '{"ok":true,"result":{"message_id":1}}' };
        if (r.error) { req.emit('error', new Error(r.error)); return; }
        const res = new EventEmitter();
        res.statusCode = r.status; res.headers = {}; res.setEncoding = () => {}; res.resume = () => {};
        if (cb) cb(res);
        req.emit('response', res);
        setImmediate(() => { res.emit('data', Buffer.from(r.body)); res.emit('end'); });
      });
    };
    return req;
  }
  for (const [name, kind] of [['https', 'https'], ['http', 'http']]) {
    const mod = require(name);
    mod.request = (...a) => makeRequest(kind, a);
    mod.get = (...a) => { const r = makeRequest(kind, a); r.end(); return r; };
  }
  globalThis.fetch = async (u, init) => {
    ctl.netLog.push({ kind: 'fetch', url: String(u), method: (init && init.method) || 'GET' });
    if (ctl.net.offline) throw offlineError(String(u));
    const r = ctl.net.handler ? ctl.net.handler({ url: String(u) }) : { status: 200, body: '{"ok":true,"result":{}}' };
    return new Response(r.body, { status: r.status });
  };
  const dns = require('dns');
  dns.lookup = (host, o, cb) => { if (typeof o === 'function') cb = o; setImmediate(() => (ctl.net.offline ? cb(offlineError(host)) : cb(null, '127.0.0.1', 4))); };
  dns.resolve = (host, ...rest) => { const cb = rest[rest.length - 1]; setImmediate(() => (ctl.net.offline ? cb(offlineError(host)) : cb(null, ['127.0.0.1']))); };
  dns.promises.lookup = async (host) => { if (ctl.net.offline) throw offlineError(host); return { address: '127.0.0.1', family: 4 }; };
  dns.promises.resolve = async (host) => { if (ctl.net.offline) throw offlineError(host); return ['127.0.0.1']; };
  const nodeNet = require('net');
  nodeNet.connect = nodeNet.createConnection = (...a) => {
    const s = new EventEmitter();
    s.setTimeout = () => s; s.destroy = () => {}; s.end = () => {}; s.write = () => true; s.setKeepAlive = () => s; s.unref = () => s;
    ctl.netLog.push({ kind: 'tcp', args: jsonSafe(a.filter((x) => typeof x !== 'function')) });
    setImmediate(() => { if (ctl.net.offline) s.emit('error', Object.assign(new Error('ECONNREFUSED'), { code: 'ECONNREFUSED' })); else s.emit('connect'); });
    return s;
  };

  // ---- updater
  ctl.autoUpdater = loose(Object.assign(new EventEmitter(), {
    autoDownload: true, autoInstallOnAppQuit: true, logger: null,
    checkForUpdates: async () => null, checkForUpdatesAndNotify: async () => null,
    downloadUpdate: async () => [], quitAndInstall: () => { log('autoUpdater.quitAndInstall', []); },
  }), (p) => noop('autoUpdater.' + p));

  const net = { isOnline: () => !ctl.net.offline, request: (...a) => makeRequest('electron-net', a) };
  const electronStub = loose({ app, BrowserWindow, ipcMain, dialog, shell, net, clipboard: { writeText: noop('clipboard.writeText') } }, (p) => hole('electron.' + p));

  const origLoad = Module._load;
  Module._load = function (request) {
    if (request === 'electron') return electronStub;
    if (request === 'electron-updater') return { autoUpdater: ctl.autoUpdater };
    return origLoad.apply(this, arguments);
  };
  return ctl;
}

module.exports = { install, jsonSafe };
```

### `normalize.cjs`

```js
'use strict';
function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function makeStr(ctx) {
  const tmpRe = ctx.tmp ? new RegExp(esc(ctx.tmp.replace(/\\/g, '/')), 'gi') : null;
  const rootRe = ctx.root ? new RegExp(esc(ctx.root.replace(/\\/g, '/')), 'gi') : null;
  return function str(s) {
    let x = s.replace(/\\/g, '/');
    if (tmpRe) x = x.replace(tmpRe, '<TMP>');
    if (rootRe) x = x.replace(rootRe, '<ROOT>');
    x = x.replace(/\b\d{4}-\d{2}-\d{2}[T_ ]\d{2}[-:.]\d{2}[-:.]\d{2}(?:\.\d+)?Z?/g, '<TS>');
    x = x.replace(/\b\d{8}[-_T]\d{6}\b/g, '<STAMP>');
    x = x.replace(/\b\d{13}\b/g, '<MS>');
    x = x.replace(/\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/g, '<HASH>');
    x = x.replace(/-{2,}[A-Za-z0-9]{16,}/g, '<BOUNDARY>');
    x = x.replace(/gympro-verify-[A-Za-z0-9]+/g, '<TMPDIR>');
    return x;
  };
}
function walk(v, str) {
  if (typeof v === 'string') return str(v);
  if (typeof v === 'number' && Number.isInteger(v) && v >= 1e12 && v < 1e13) return '<MS>';
  if (Array.isArray(v)) return v.map((x) => walk(x, str));
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) o[str(k)] = walk(v[k], str);
    return o;
  }
  return v;
}
function normalize(value, ctx) { return walk(value, makeStr(ctx)); }
module.exports = { normalize };
```

### `boot.cjs`

```js
'use strict';
const path = require('path');
const fs = require('fs');
const { install, jsonSafe } = require('./fakeElectron.cjs');

function dayStr(offset) {
  const d = new Date();
  d.setDate(d.getDate() + (offset || 0));
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

async function settle(ctl, maxMs) {
  let last = -1; let stable = 0; const t0 = Date.now();
  while (Date.now() - t0 < (maxMs || 12000)) {
    await new Promise((r) => setTimeout(r, 100));
    if (ctl.handlers.size === last && last > 0) { stable += 1; if (stable >= 4) return; } else { stable = 0; last = ctl.handlers.size; }
  }
}

async function boot(root, opts) {
  opts = opts || {};
  const ctl = install({ root });
  if (typeof opts.seed === 'function') {
    const Database = require('better-sqlite3');
    const sdb = new Database(ctl.dbPath);
    opts.seed(sdb, ctl);
    sdb.close();
  }
  require(path.join(root, 'electron', 'main.js'));
  await settle(ctl, opts.settleMs);
  return ctl;
}

function makeHelper(ctl, out) {
  const Database = require('better-sqlite3');
  const open = (ro) => new Database(ctl.dbPath, ro ? { readonly: true, fileMustExist: true } : {});
  const h = {
    ctl,
    day: dayStr,
    async invoke(channel, ...args) {
      const fn = ctl.handlers.get(channel);
      if (!fn) throw new Error('NO_HANDLER ' + channel);
      ctl.invoked.add(channel);
      const event = { sender: ctl.windows[0] ? ctl.windows[0].webContents : {} };
      try { return { ok: true, value: jsonSafe(await fn(event, ...args)) }; }
      catch (e) { return { ok: false, threw: String((e && e.message) || e) }; }
    },
    async call(label, channel, ...args) {
      const result = await h.invoke(channel, ...args);
      out.steps.push({ label, channel, result });
      return result;
    },
    sql(text, params) { const db = open(false); const r = db.prepare(text).run(...(params || [])); db.close(); return { changes: r.changes }; },
    query(text, params) { const db = open(true); const r = db.prepare(text).all(...(params || [])); db.close(); return jsonSafe(r); },
    dump(label) {
      const db = open(true);
      const names = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name);
      const snap = {};
      for (const n of names) snap[n] = db.prepare('SELECT * FROM "' + n + '" ORDER BY rowid').all();
      db.close();
      out.dumps[label] = jsonSafe(snap);
    },
    schema(label) {
      const db = open(true);
      const rows = db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").all();
      db.close();
      out.dumps['schema:' + label] = rows.map((r) => ({ type: r.type, name: r.name, sql: String(r.sql || '').replace(/\s+/g, ' ').trim() }));
    },
    tree(label) {
      const acc = [];
      (function walk(dir) {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
          const p = path.join(dir, e.name);
          if (e.isDirectory()) walk(p);
          else if (!/(-wal|-shm)$/.test(e.name)) acc.push(path.relative(ctl.userData, p).replace(/\\/g, '/'));
        }
      })(ctl.userData);
      out.dumps['tree:' + label] = acc.sort();
    },
    tmpFile(name, content) { const p = path.join(ctl.tmp, name); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, content); return p; },
    tmpPath(name) { return path.join(ctl.tmp, name); },
    dialogs(o) { Object.assign(ctl.dialog, o); },
    offline(flag) { ctl.net.offline = !!flag; },
    netHandler(fn) { ctl.net.handler = fn; },
    emitUpdater(evt, payload) { ctl.autoUpdater.emit(evt, payload); },
    record(label, value) { out.steps.push({ label, channel: null, result: jsonSafe(value) }); },
    readText(p) { return fs.readFileSync(p, 'utf8'); },
  };
  return h;
}

module.exports = { boot, makeHelper, dayStr };
```

## 4.5 Scenario runner, differ, coverage (`scripts/verify/`)

### `run-scenario.cjs` (child process, always started through the Electron runner)

```js
'use strict';
const path = require('path');
const fs = require('fs');
const util = require('util');
const { boot, makeHelper } = require('./harness/boot.cjs');
const { normalize } = require('./harness/normalize.cjs');

function arg(n) { const i = process.argv.indexOf('--' + n); return i > -1 ? process.argv[i + 1] : null; }

(async () => {
  const root = path.resolve(arg('root'));
  const scenarioPath = path.resolve(arg('scenario'));
  const outPath = path.resolve(arg('out'));
  const out = { steps: [], dumps: {}, console: [], unhandled: [] };
  let seed = 123456789;
  Math.random = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const nodeCrypto = require('crypto');
  nodeCrypto.randomInt = (a, b) => { if (b === undefined) { b = a; a = 0; } return a + Math.floor(Math.random() * (b - a)); };
  const fmt = (x) => (x instanceof Error ? 'Error: ' + x.message : typeof x === 'string' ? x : util.inspect(x, { depth: 2, breakLength: Infinity }));
  for (const k of ['log', 'info', 'warn', 'error']) console[k] = (...a) => { out.console.push(k + ': ' + a.map(fmt).join(' ')); };
  process.on('unhandledRejection', (e) => { out.unhandled.push(String((e && e.message) || e)); });
  let code = 0; let tmp = '';
  try {
    const mod = require(scenarioPath);
    const scenario = typeof mod === 'function' ? { run: mod } : mod;
    const ctl = await boot(root, { seed: scenario.seed });
    tmp = ctl.tmp;
    const h = makeHelper(ctl, out);
    out.bootChannels = Array.from(ctl.handlers.keys()).sort();
    await scenario.run(h);
    await new Promise((r) => setTimeout(r, 200));
    out.callLog = ctl.callLog; out.netLog = ctl.netLog; out.invoked = Array.from(ctl.invoked).sort();
  } catch (e) { out.fatal = String((e && e.stack) || e); code = 1; }
  fs.writeFileSync(outPath, JSON.stringify(normalize(out, { root, tmp }), null, 1));
  process.exit(code);
})();
```

### `diff-ipc.cjs` (parent, plain Node)

```js
'use strict';
// usage: node scripts/verify/diff-ipc.cjs [--only=<prefix>] [--self]
//   --self compares baseline vs baseline (determinism check of the scenarios themselves)
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');
const scenDir = path.join(__dirname, 'scenarios');
const outDir = path.join(os.tmpdir(), 'gympro-diff');
fs.mkdirSync(outDir, { recursive: true });
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice(7) : '';
const self = process.argv.includes('--self');
const baselineRoot = path.join(repo, '.baseline');
const currentRoot = self ? baselineRoot : repo;

function run(root, file, out) {
  return spawnSync(process.execPath, [
    path.join(repo, 'scripts', 'run-in-electron-node.cjs'),
    path.join(__dirname, 'run-scenario.cjs'),
    '--root', root, '--scenario', file, '--out', out,
  ], { encoding: 'utf8', timeout: 180000 });
}
function show(x) { const s = JSON.stringify(x); return String(s).slice(0, 220); }
function firstDiff(a, b, p) {
  if (a === b) return null;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return p + ': ' + show(a) + ' != ' + show(b);
  if (Array.isArray(a) !== Array.isArray(b)) return p + ': array vs object';
  const keys = Array.from(new Set(Object.keys(a).concat(Object.keys(b))));
  for (const k of keys) {
    const d = firstDiff(a[k], b[k], p + (Array.isArray(a) ? '[' + k + ']' : '.' + k));
    if (d) return d;
  }
  return null;
}
function load(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }

const files = fs.readdirSync(scenDir).filter((f) => f.endsWith('.scenario.cjs') && (!only || f.startsWith(only))).sort();
if (!files.length) { console.error('NO SCENARIOS MATCH ' + only); process.exit(1); }
let failed = 0;
const union = new Set();
for (const f of files) {
  const file = path.join(scenDir, f);
  const base = path.join(outDir, f + '.base.json');
  const cur = path.join(outDir, f + '.cur.json');
  fs.rmSync(base, { force: true }); fs.rmSync(cur, { force: true });
  const rb = run(baselineRoot, file, base);
  const ob = load(base);
  if (rb.status !== 0 || !ob || ob.fatal) {
    console.error('SCENARIO BROKEN ON BASELINE: ' + f + '\n' + ((ob && ob.fatal) || rb.stderr || rb.stdout || '').slice(0, 2500));
    failed++; continue;
  }
  const rc = run(currentRoot, file, cur);
  const oc = load(cur);
  if (!oc) { console.error('NO OUTPUT FROM CURRENT: ' + f + '\n' + (rc.stderr || rc.stdout || '').slice(0, 2500)); failed++; continue; }
  const d = firstDiff(ob, oc, '$');
  if (d) { console.error('DIFF in ' + f + '\n  first mismatch: ' + d + '\n  files: ' + base + ' | ' + cur); failed++; continue; }
  (oc.invoked || []).forEach((c) => union.add(c));
  console.log('OK diff-ipc ' + f);
}
if (!only && !self) fs.writeFileSync(path.join(outDir, 'invoked-union.json'), JSON.stringify(Array.from(union).sort()));
if (failed) { console.error('diff-ipc FAILED (' + failed + ')'); process.exit(1); }
console.log('OK diff-ipc ' + files.length + ' scenarios');
```

### `coverage-channels.cjs`

```js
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
```

`scripts/verify/scenarios/coverage-exclusions.json` starts as `{}`. A channel may be excluded only with a written reason (for example `"updater:quitAndInstall": "would quit the app"`), and only in Step 0.34.

## 4.6 Contract and frozen-file checks

### `ipc-contract.cjs` (start through the runner)

```js
'use strict';
const path = require('path');
const fs = require('fs');
const repo = path.resolve(__dirname, '..', '..');
const { boot } = require('./harness/boot.cjs');
(async () => {
  const ctl = await boot(repo, {});
  const actual = Array.from(ctl.handlers.keys()).sort();
  const expected = JSON.parse(fs.readFileSync(path.join(repo, 'docs', 'refactor', 'ipc-contract.json'), 'utf8')).channels.slice().sort();
  const missing = expected.filter((c) => !actual.includes(c));
  const extra = actual.filter((c) => !expected.includes(c));
  if (missing.length || extra.length || actual.length !== 82) {
    console.error('IPC CONTRACT BROKEN. missing: [' + missing.join(', ') + '] extra: [' + extra.join(', ') + '] count: ' + actual.length);
    process.exit(1);
  }
  console.log('OK ipc-contract 82 channels');
  process.exit(0);
})().catch((e) => { console.error(String((e && e.stack) || e)); process.exit(1); });
```

### `frozen-hashes.cjs`

```js
'use strict';
// usage: node scripts/verify/frozen-hashes.cjs            (verify)
//        node scripts/verify/frozen-hashes.cjs --write    (record all, Step 0.12 only)
//        node scripts/verify/frozen-hashes.cjs --write --only=package.json   (Step 10.2 only)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const repo = path.resolve(__dirname, '..', '..');
const file = path.join(repo, 'docs', 'refactor', 'frozen-hashes.json');
const list = ['electron/preload.js', 'electron/package.json', 'bill/bill.html', 'bill/logo.png', 'src/index.css', 'tailwind.config.js', 'postcss.config.js', 'vite.config.js', 'electron-builder.yml', 'index.html', 'package.json'];
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(repo, p))).digest('hex');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
if (process.argv.includes('--write')) {
  const cur = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  for (const p of list) if (!onlyArg || onlyArg.slice(7) === p) cur[p] = sha(p);
  fs.writeFileSync(file, JSON.stringify(cur, null, 2));
  console.log('OK frozen-hashes written');
  process.exit(0);
}
const rec = JSON.parse(fs.readFileSync(file, 'utf8'));
const bad = list.filter((p) => rec[p] !== sha(p));
if (bad.length) { console.error('FROZEN FILE CHANGED: ' + bad.join(', ')); process.exit(1); }
console.log('OK frozen-hashes ' + list.length);
```

## 4.7 Layer checker `scripts/verify/layers.cjs`

Config file `docs/refactor/layers-enforced.json` (created in Step 0.13, edited by later steps):

```json
{
  "backendExempt": [],
  "ipcEnforced": [],
  "frontendEnforce": false,
  "frontendExempt": [],
  "locExempt": ["src/utils/changelog.js"]
}
```

- `backendExempt`: files temporarily allowed to break a rule (each entry is removed by the step that fixes it; must be empty at Step 9.4).
- `ipcEnforced`: ipc files already refactored; the SQL/fs/crypto ban applies only to them.
- `frontendExempt`: frontend files still allowed to use `window.electronAPI` (filled in Step 10.6, shrinks to empty by Phase 15).

```js
'use strict';
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');
const cfgPath = path.join(repo, 'docs', 'refactor', 'layers-enforced.json');
const cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, 'utf8')) : {};
const strict = process.argv.includes('--strict');
const errors = [];
const rel = (f) => path.relative(repo, f).replace(/\\/g, '/');
function list(dir, exts, acc) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') list(p, exts, acc); }
    else if (exts.test(e.name)) acc.push(p);
  }
  return acc;
}
const B = path.join(repo, 'electron');
const LAYERS = ['ipc', 'services', 'repositories', 'domain', 'utils', 'integrations', 'printing', 'core', 'bootstrap'];
const ALLOW = {
  ipc: ['bootstrap', 'services', 'utils'],
  services: ['repositories', 'domain', 'utils', 'integrations', 'printing', 'core', 'services'],
  repositories: ['core', 'repositories'],
  domain: ['domain', 'utils'],
  utils: ['utils'],
  integrations: ['integrations', 'core', 'utils'],
  printing: ['printing', 'domain', 'core', 'utils'],
  core: ['core', 'utils'],
  bootstrap: LAYERS.concat(['root']),
  root: LAYERS.concat(['root']),
};
const layerOf = (abs) => { const r = path.relative(B, abs).split(path.sep)[0]; return LAYERS.includes(r) ? r : 'root'; };
const exemptB = new Set(cfg.backendExempt || []);
const ipcOn = new Set(cfg.ipcEnforced || []);

for (const f of list(B, /\.js$/, [])) {
  const r = rel(f);
  if (exemptB.has(r)) continue;
  const layer = layerOf(f);
  const text = fs.readFileSync(f, 'utf8');
  const re = /require\(\s*['"]([^'"]+)['"]\s*\)/g;
  let m;
  while ((m = re.exec(text))) {
    const spec = m[1];
    if (spec.startsWith('.')) {
      const target = layerOf(path.resolve(path.dirname(f), spec));
      if (!ALLOW[layer].includes(target)) errors.push(r + ': layer "' + layer + '" must not import layer "' + target + '" (' + spec + ')');
      if (layer === 'services' && /core[\\/]db[\\/]/.test(path.resolve(path.dirname(f), spec)) && !/transaction/.test(spec)) errors.push(r + ': services may only import core/db/transaction');
    } else {
      if (spec === 'electron' && ['services', 'repositories', 'domain', 'utils', 'integrations'].includes(layer)) errors.push(r + ': "' + layer + '" must not require electron');
      if (spec === 'better-sqlite3' && !['core', 'root'].includes(layer)) errors.push(r + ': better-sqlite3 only allowed in core/db and db.js');
      if (spec === 'fs' && ['domain', 'utils', 'repositories'].includes(layer)) errors.push(r + ': "' + layer + '" must not require fs');
    }
  }
  const sql = /\.prepare\(|\.exec\(\s*[`'"]/.test(text);
  if (sql && (layer === 'services' || layer === 'domain' || layer === 'printing' || layer === 'bootstrap' || (layer === 'ipc' && ipcOn.has(r)))) errors.push(r + ': raw SQL not allowed in "' + layer + '"');
  if (layer === 'domain' && (/Date\.now\(/.test(text) || /new Date\(\s*\)/.test(text))) errors.push(r + ': domain must not read the clock (Date.now / new Date())');
  if (layer === 'ipc' && ipcOn.has(r) && /require\(\s*['"](fs|adm-zip|bcryptjs|https|path)['"]\s*\)/.test(text)) errors.push(r + ': enforced ipc file must not require fs/adm-zip/bcryptjs/https/path');
}

if (cfg.frontendEnforce) {
  const S = path.join(repo, 'src');
  const exemptF = new Set(cfg.frontendExempt || []);
  for (const f of list(S, /\.(js|jsx)$/, [])) {
    const r = rel(f);
    if (r.startsWith('src/__tests__/')) continue;
    const text = fs.readFileSync(f, 'utf8');
    if (/electronAPI/.test(text) && !r.startsWith('src/services/api/') && !exemptF.has(r)) errors.push(r + ': electronAPI only allowed in src/services/api');
    if (/^src\/features\/[^/]+\/(?:[^/]+\/)*components\//.test(r) && /from\s+['"][^'"]*services\/api/.test(text)) errors.push(r + ': feature components must not import services/api');
    if (r.startsWith('src/domain/') && /from\s+['"](react|react-dom|react-router-dom)['"]|services\//.test(text)) errors.push(r + ': src/domain must be pure');
  }
}

if (strict) {
  const loxEx = new Set(cfg.locExempt || []);
  if ((cfg.backendExempt || []).length) errors.push('backendExempt must be empty in strict mode');
  if (cfg.frontendEnforce && (cfg.frontendExempt || []).length) errors.push('frontendExempt must be empty in strict mode');
  for (const f of list(B, /\.js$/, []).concat(list(path.join(repo, 'src'), /\.(js|jsx)$/, []))) {
    const r = rel(f);
    if (r.startsWith('src/__tests__/') || loxEx.has(r)) continue;
    const n = fs.readFileSync(f, 'utf8').split(/\r?\n/).length;
    if (n > 300) errors.push(r + ': ' + n + ' lines (max 300)');
  }
}

if (errors.length) { console.error('LAYER VIOLATIONS:\n  ' + errors.join('\n  ')); process.exit(1); }
console.log('OK layers' + (strict ? ' (strict)' : ''));
```

## 4.8 Gate runner `scripts/verify/gate.cjs`

```js
'use strict';
// usage: node scripts/verify/gate.cjs fast|main|ui|all [--only=<name>]
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');
const level = process.argv[2];
if (!['fast', 'main', 'ui', 'all'].includes(level)) { console.error('usage: gate.cjs fast|main|ui|all [--only=<name>]'); process.exit(2); }
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice(7) : '';

function run(label, cmd, args, shell) {
  process.stdout.write('[gate] ' + label + ' ... ');
  const r = spawnSync(cmd, args, { cwd: repo, encoding: 'utf8', shell: !!shell, timeout: 900000 });
  if (r.status !== 0) {
    console.log('FAIL');
    console.log((r.stdout || '').slice(-4000));
    console.log((r.stderr || '').slice(-4000));
    process.exit(1);
  }
  console.log('ok');
  return r;
}
function walk(dir, re, acc) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p, re, acc); } else if (re.test(e.name)) acc.push(p);
  }
  return acc;
}
const node = process.execPath;
const v = (name) => path.join('scripts', 'verify', name);

const syntaxFiles = walk(path.join(repo, 'electron'), /\.js$/, []).concat(walk(path.join(repo, 'scripts', 'verify'), /\.cjs$/, []), walk(path.join(repo, 'scripts', 'refactor'), /\.cjs$/, []));
process.stdout.write('[gate] syntax (' + syntaxFiles.length + ' files) ... ');
for (const f of syntaxFiles) {
  const r = spawnSync(node, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) { console.log('FAIL\n' + f + '\n' + r.stderr); process.exit(1); }
}
console.log('ok');
run('no-secrets', node, [v('no-secrets.cjs')]);
run('no-long-dash', node, [v('no-long-dash.cjs')]);
run('frozen-hashes', node, [v('frozen-hashes.cjs')]);
run('layers', node, [v('layers.cjs')]);

if (level === 'main' || level === 'all') {
  run('ipc-contract', node, [path.join('scripts', 'run-in-electron-node.cjs'), v('ipc-contract.cjs')]);
  run('diff-ipc' + (only ? ' --only=' + only : ''), node, [v('diff-ipc.cjs')].concat(only ? ['--only=' + only] : []));
  if (!only) run('coverage-channels', node, [v('coverage-channels.cjs')]);
}
if (level === 'ui' || level === 'all') {
  if (!fs.existsSync(path.join(repo, 'node_modules', 'vitest'))) { console.error('vitest is not installed (Step 10.2 not done yet)'); process.exit(1); }
  run('vitest' + (only ? ' ' + only : ''), 'npx vitest run' + (only ? ' ' + only : ''), [], true);
}
run('vite build', 'npx vite build', [], true);
console.log('GATE PASSED ' + level);
```

## 4.9 Refactor helper tools (`scripts/refactor/`)

### `outline.cjs`

```js
'use strict';
// usage: node scripts/refactor/outline.cjs <file>     |     node scripts/refactor/outline.cjs --all
// --all writes docs/refactor/outlines/<flat-name>.txt for every file under .baseline/electron and .baseline/src
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');

function outline(file) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const out = ['FILE ' + path.relative(repo, file).replace(/\\/g, '/') + '  LOC ' + lines.length];
  const handlers = [];
  lines.forEach((ln, i) => {
    const n = i + 1; let m;
    if ((m = ln.match(/ipcMain\.(handle|on)\(\s*['"]([^'"]+)['"]/))) { handlers.push({ n, name: m[2] }); out.push('L' + n + ' IPC ' + m[2]); }
    else if ((m = ln.match(/^(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)/))) out.push('L' + n + ' FUNCTION ' + m[1]);
    else if ((m = ln.match(/^\s{0,2}(?:export\s+default\s+)?(?:function|const)\s+([A-Z][A-Za-z0-9]*)\s*(?:=|\()/))) out.push('L' + n + ' COMPONENT ' + m[1]);
    else if ((m = ln.match(/^(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s*)?(?:\(|function|[A-Za-z0-9_$]+\s*=>)/))) out.push('L' + n + ' ARROW ' + m[1]);
    if (/^(?:import\s|.*=\s*require\()/.test(ln)) out.push('L' + n + ' IMPORT ' + ln.trim().slice(0, 110));
    if ((m = ln.match(/window\.electronAPI[A-Za-z0-9_.?]*/))) out.push('L' + n + ' API ' + m[0]);
    if (/useState\(/.test(ln)) out.push('L' + n + ' STATE ' + ln.trim().slice(0, 90));
    if (/useEffect\(/.test(ln)) out.push('L' + n + ' EFFECT');
    if (/sessionStorage|localStorage/.test(ln)) out.push('L' + n + ' STORAGE ' + ln.trim().slice(0, 100));
    if (/['"]owner['"]|isOwner/.test(ln)) out.push('L' + n + ' ROLE ' + ln.trim().slice(0, 100));
    if (/\.prepare\(/.test(ln)) out.push('L' + n + ' SQL ' + ln.trim().slice(0, 100));
    if (/setInterval|setTimeout/.test(ln)) out.push('L' + n + ' TIMER ' + ln.trim().slice(0, 80));
    if (/module\.exports|export default/.test(ln)) out.push('L' + n + ' EXPORT ' + ln.trim().slice(0, 100));
  });
  out.push('--- HANDLER RANGES ---');
  handlers.forEach((h, i) => { const end = i + 1 < handlers.length ? handlers[i + 1].n - 1 : lines.length; out.push('L' + h.n + '-L' + end + ' ' + h.name + ' (' + (end - h.n + 1) + ' lines)'); });
  return out.join('\n') + '\n';
}
function walk(dir, acc) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc); else if (/\.(js|jsx)$/.test(e.name)) acc.push(p);
  }
  return acc;
}
if (process.argv[2] === '--all') {
  const dest = path.join(repo, 'docs', 'refactor', 'outlines');
  fs.mkdirSync(dest, { recursive: true });
  const files = walk(path.join(repo, '.baseline', 'electron'), []).concat(walk(path.join(repo, '.baseline', 'src'), []));
  for (const f of files) fs.writeFileSync(path.join(dest, path.relative(path.join(repo, '.baseline'), f).replace(/[\\/]/g, '__') + '.txt'), outline(f));
  console.log('OK outlines ' + files.length);
} else {
  process.stdout.write(outline(path.resolve(process.argv[2])));
}
```

### `unused.cjs` (used by recipe R-CLEAN)

```js
'use strict';
// usage: node scripts/refactor/unused.cjs <file>  -> prints declared names that are never used again
const fs = require('fs');
const text = fs.readFileSync(process.argv[2], 'utf8');
const names = new Set();
let m;
const reA = /^\s*(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=/gm;
const reB = /^\s*(?:const|let|var)\s*\{([^}]+)\}\s*=/gm;
const reC = /^\s*(?:async\s+)?function\s+([A-Za-z0-9_$]+)/gm;
while ((m = reA.exec(text))) names.add(m[1]);
while ((m = reB.exec(text))) m[1].split(',').forEach((s) => { const n = s.split(':').pop().trim(); if (n) names.add(n); });
while ((m = reC.exec(text))) names.add(m[1]);
const unused = Array.from(names).filter((n) => (text.match(new RegExp('(?<![A-Za-z0-9_$.])' + n.replace(/\$/g, '\\$') + '(?![A-Za-z0-9_$])', 'g')) || []).length <= 1);
console.log(unused.length ? 'UNUSED: ' + unused.join(', ') : 'NONE UNUSED');
```

### `loc.cjs`

```js
'use strict';
// usage: node scripts/refactor/loc.cjs            -> prints the 15 largest files in electron/ and src/
const fs = require('fs');
const path = require('path');
const repo = path.resolve(__dirname, '..', '..');
const rows = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '__tests__') walk(p); }
    else if (/\.(js|jsx)$/.test(e.name)) rows.push([fs.readFileSync(p, 'utf8').split(/\r?\n/).length, path.relative(repo, p).replace(/\\/g, '/')]);
  }
})(repo + path.sep + 'electron');
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== '__tests__') walk(p); }
    else if (/\.(js|jsx)$/.test(e.name)) rows.push([fs.readFileSync(p, 'utf8').split(/\r?\n/).length, path.relative(repo, p).replace(/\\/g, '/')]);
  }
})(repo + path.sep + 'src');
rows.sort((a, b) => b[0] - a[0]).slice(0, 15).forEach((r) => console.log(String(r[0]).padStart(6) + '  ' + r[1]));
```

---
## 4.10 Scenario skeletons (created in Phase 0)

Scenario `00-boot.scenario.cjs` (fresh DB; adjust call args ONLY if `.baseline/electron/preload.js` shows different arguments):

```js
'use strict';
module.exports = async function (h) {
  h.schema('after-boot');
  await h.dump('after-boot');
  await h.call('owner exists on fresh db', 'auth:checkOwnerExists');
  await h.call('seeded packages', 'packages:getAll');
  await h.call('clients empty', 'clients:getAll');
  h.tree('userData-after-boot');
};
```

Scenario `01-legacy-startup.scenario.cjs` (I1, I2, I8: boots on an OLD-style database so every startup migration runs). Before using it, read the freeze code in `.baseline/electron/ipc/subscriptions.ipc.js` L225-L348 and `electron/schema.js` (sync function) and replace the `freeze_mode` and `status` strings below with the exact strings the code uses. If the baseline itself throws on this seed, adjust the seed (max 3 attempts); the gate compares baseline vs current, so the seed only has to boot on the baseline.

```js
'use strict';
module.exports = {
  seed(db, ctl) {
    const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); const p = (v) => String(v).padStart(2, '0'); return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate()); };
    db.exec(`
      CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, full_name TEXT NOT NULL, username TEXT NOT NULL UNIQUE, password TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('owner','admin','reception','coach')), master_pin TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
      CREATE TABLE packages (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT, duration_days INTEGER NOT NULL,
        default_price REAL NOT NULL, is_active INTEGER NOT NULL DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
      CREATE TABLE clients (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL, weight_kg REAL NOT NULL,
        status TEXT DEFAULT 'active', registered_at DATETIME DEFAULT CURRENT_TIMESTAMP);
      CREATE TABLE subscriptions (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
        package_id INTEGER, start_date TEXT NOT NULL, end_date TEXT NOT NULL, duration_days INTEGER DEFAULT 30, price REAL DEFAULT 0,
        paid_amount REAL DEFAULT 0, remaining_amount REAL DEFAULT 0, is_deferred INTEGER DEFAULT 0, status TEXT NOT NULL DEFAULT 'active',
        frozen_on TEXT, frozen_days INTEGER DEFAULT 0, freeze_reason TEXT, freeze_mode TEXT, freeze_end_date TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
    `);
    const u = db.prepare('INSERT INTO users (full_name, username, password, role) VALUES (?,?,?,?)');
    u.run('Legacy Admin', 'boss', 'x', 'admin');      // id 1 must become owner
    u.run('Coach One', 'coach1', 'x', 'coach');       // id 2 must become reception
    u.run('Second Owner', 'owner2', 'x', 'owner');    // id 3 must become reception
    const c = db.prepare('INSERT INTO clients (name, phone, weight_kg, status) VALUES (?,?,?,?)');
    c.run('Client One', '01000000001', 70, 'OVERDUE');
    c.run('Client Two', '01000000002', 80, 'active');
    c.run('Client Three', '01000000003', 65, 'active');
    c.run('Client Four', '01000000004', 90, 'active');
    const s = db.prepare('INSERT INTO subscriptions (client_id, start_date, end_date, status, frozen_on, frozen_days, freeze_mode, freeze_end_date) VALUES (?,?,?,?,?,?,?,?)');
    s.run(1, d(-60), d(-30), 'OVERDUE', null, 0, null, null);            // legacy status -> expired
    s.run(2, d(-40), d(-10), 'active', null, 0, null, null);             // active but past end_date -> expired
    s.run(3, d(-20), d(20), 'frozen', d(-5), 0, 'timed', d(-1));         // timed freeze already finished -> auto unfreeze, end_date shifted
    s.run(4, d(-10), d(30), 'frozen', d(-3), 0, 'indefinite', null);     // indefinite freeze -> stays frozen
  },
  async run(h) {
    h.schema('after-legacy-boot');
    await h.dump('after-legacy-boot');
    await h.call('users after boot', 'auth:getUsers');
    await h.call('packages seeded after boot', 'packages:getAll');
    await h.call('clients after boot', 'clients:getAll');
  },
};
```

## 4.11 Frontend differential harness (created in Step 10.3, after `npm install` in Step 10.2)

Same idea as the backend: render the BASELINE page (`.baseline/src/...`) and the CURRENT page with the same fake `window.electronAPI`, the same user, the same frozen date, perform the same clicks, and compare the normalized HTML after every interaction AND the list of API calls made (this proves, for example, that payments are not fetched for `reception`).

`vitest.config.js` (new file; `vite.config.js` stays frozen):

```js
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    css: false,
    testTimeout: 30000,
    setupFiles: ['./src/__tests__/setup.js'],
    include: ['src/__tests__/**/*.test.{js,jsx}'],
  },
});
```

`src/__tests__/setup.js`:

```js
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

class RO { observe() {} unobserve() {} disconnect() {} }
globalThis.ResizeObserver = globalThis.ResizeObserver || RO;
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } }));
window.scrollTo = () => {};
Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || function () {};
afterEach(() => { cleanup(); });
```

`src/__tests__/helpers/diffKit.jsx`:

```jsx
import React from 'react';
import { render, act, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { vi } from 'vitest';

export const wait = (ms) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
export const flush = async () => { for (let i = 0; i < 6; i += 1) await wait(0); };

export function normalizeHtml(html) {
  return html.replace(/:r[0-9a-z]+:/g, ':rX:').replace(/recharts\d+/g, 'recharts#').replace(/\s+/g, ' ').trim();
}

// Fake window.electronAPI: any path resolves to results[path] (value or function) or { success: true }.
// Names starting with "on" (event subscriptions) return an unsubscribe function.
export function makeApi(results = {}) {
  const calls = [];
  const make = (parts) => new Proxy(function () {}, {
    get(_t, p) {
      if (p === '__calls') return calls;
      if (p === 'then' || typeof p === 'symbol') return undefined;
      return make(parts.concat(String(p)));
    },
    apply(_t, _this, args) {
      const key = parts.join('.');
      calls.push({ key, args: JSON.parse(JSON.stringify(args)) });
      if (/^on[A-Z]/.test(parts[parts.length - 1])) return () => {};
      const r = key in results ? results[key] : { success: true };
      return Promise.resolve(typeof r === 'function' ? r(...args) : JSON.parse(JSON.stringify(r)));
    },
  });
  return make([]);
}

// tree = { Page, AuthProvider }. scenario(utils, snap) performs interactions.
export async function runTree(tree, { route = '/', path = '*', session = {}, api, now = '2026-11-07T10:00:00', scenario }) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(now));
  sessionStorage.clear(); localStorage.clear();
  Object.entries(session).forEach(([k, v]) => sessionStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
  window.electronAPI = api;
  const snaps = [];
  let utils;
  await act(async () => {
    utils = render(
      <MemoryRouter initialEntries={[route]}>
        <tree.AuthProvider>
          <Routes><Route path={path} element={<tree.Page />} /></Routes>
        </tree.AuthProvider>
      </MemoryRouter>,
    );
  });
  await flush();
  const snap = (label) => snaps.push({ label, html: normalizeHtml(utils.container.innerHTML) });
  snap('initial');
  if (scenario) await scenario(utils, snap);
  const result = { snaps, calls: api.__calls, storage: JSON.stringify(Object.entries(sessionStorage).sort()) };
  cleanup(); vi.useRealTimers();
  return result;
}

// Runs the same scenario on baseline and current trees; returns both results for toEqual.
export async function compareTrees(baseline, current, makeOpts) {
  const a = await runTree(baseline, makeOpts());
  const b = await runTree(current, makeOpts());
  return { a, b };
}
```

Example differential test (`src/__tests__/diff/dashboard.diff.test.jsx`; real names for the user storage key, `AuthProvider` export, and API result shapes come from FACTS F12 and F14):

```jsx
import { describe, it, expect } from 'vitest';
import { fireEvent } from '@testing-library/react';
import * as BaseAuth from '../../../.baseline/src/context/AuthContext.jsx';
import BasePage from '../../../.baseline/src/pages/Dashboard.jsx';
import * as CurAuth from '../../context/AuthContext.jsx';
import CurPage from '../../pages/Dashboard.jsx';
import { compareTrees, makeApi } from '../helpers/diffKit.jsx';
import { fixtures } from '../helpers/fixtures.js';

const baseline = { Page: BasePage, AuthProvider: BaseAuth.AuthProvider };
const current = { Page: CurPage, AuthProvider: CurAuth.AuthProvider };

describe.each(['owner', 'reception'])('Dashboard as %s', (role) => {
  it('renders identically and makes identical API calls', async () => {
    const { a, b } = await compareTrees(baseline, current, () => ({
      session: fixtures.sessionFor(role),
      api: makeApi(fixtures.apiResults),
    }));
    expect(b.calls).toEqual(a.calls);
    expect(b.snaps).toEqual(a.snaps);
    expect(b.storage).toEqual(a.storage);
  });
});
```

Test authoring rules: (1) the test must pass with baseline vs baseline copy BEFORE any refactor of that page (Step "diff test baseline"), (2) fixtures contain at least: 3 active, 2 expiring, 2 expired, 2 frozen clients, 1 client with debt, 1 birthday today, 2 packages, payments today, (3) every page is tested as `owner` (id 1) AND `reception` (id 2), (4) interactions are done with `fireEvent` and followed by `await flush()`; search debounce is waited with `await wait(500)`.

---
# SECTION 5: PHASE-BY-PHASE EXECUTION CHECKLIST (PHASE 0 TO PHASE 16)

Step line format: `- [ ] **X.Y [type] Title**`, then `Read` (source in `.baseline/`), `Create`/`Modify` (exact files), `Do` (exact logic and exports), `Verify` (exact commands), `Commit` (exact message). Macros `G-FAST`, `G-MAIN`, `G-UI` are defined in 1.5; recipes `R-*` in 1.7.

Phase overview:

| Phase | Subject | Risk |
| :--- | :--- | :--- |
| 0 | Safety net: secret fix, baseline tag, differential harness, 16 scenarios, FACTS recon | none (no app code) |
| 1 | Backend foundations: core, startup pipeline, bootstrap | medium |
| 2 | Small modules: shell, updater, bodyProgress, settings, payments, expenses, packages | low |
| 3 | Auth | medium |
| 4 | Alerts, notifications, reports | medium |
| 5 | Clients (998 LOC) | high |
| 6 | Subscriptions and check-in (840 LOC) | highest |
| 7 | Printing and receipt assets | medium |
| 8 | Backup, Telegram, exports (1,357 LOC) | high |
| 9 | Backend closeout | low |
| 10 | Renderer foundations (vitest, API facade, guards) | medium |
| 11 | Dashboard (745 LOC) | medium |
| 12 | Clients page (1,299 LOC) | high |
| 13 | ClientProfile (1,775 LOC) | high |
| 14 | Settings (1,946 LOC) | high |
| 15 | Reports, Login, SetupWizard, TopNav, HistoricalArchive, utils, App | medium |
| 16 | Final audit, docs, release smoke | low |

---

## PHASE 0: SAFETY NET AND HARNESS (no application code changes except the token fix)

- [x] **0.1 [V] Clean tree and working branch**
  - Do: run `git status --short`. It must print nothing. If it lists only files under `docs/refactor/` (this plan, the audit report), run `git add docs/refactor` then `git commit -m "docs: add audit report and master plan"`. If it lists anything else: STOP and ask the user to commit or discard it. Then run `git checkout -b refactor/stage1`.
  - Verify: `git status --short` prints nothing; `git branch --show-current` prints `refactor/stage1`.
  - Commit: none.

- [x] **0.2 [A] Secret scanner (red test first)**
  - Create: `scripts/verify/exists.cjs`, `scripts/verify/no-secrets.cjs` (code in 4.2).
  - Verify: `node scripts/verify/no-secrets.cjs` MUST FAIL (exit code 1) and name `scripts/publish-release.js`. That proves the scanner works. Do not commit yet.
  - Commit: none (committed together with 0.3).

- [x] **0.3 [W] Remove the hardcoded GitHub token**
  - Read: `.baseline` does not exist yet, read `scripts/publish-release.js` L1-L40 directly.
  - Modify: `scripts/publish-release.js` ONLY. This file is ESM (root `"type": "module"`): do not use `require`.
  - Do: find the string literal that starts with `ghp_` (about line 11). Replace ONLY that string literal with `process.env.GH_TOKEN`. Immediately after that declaration add: `if (!process.env.GH_TOKEN) { console.error('GH_TOKEN environment variable is required'); process.exit(1); }`. Change nothing else in the file.
  - Verify: `node scripts/verify/no-secrets.cjs` prints `OK no-secrets`; `node --check scripts/publish-release.js` prints nothing; `npx vite build` succeeds.
  - Commit: `refactor(stage1): 0.3 remove hardcoded GitHub token from publish-release`

- [x] **0.4 [H] Human: revoke the leaked token**
  - Print: "The old GitHub token is still in git history and MUST be revoked now: GitHub > Settings > Developer settings > Personal access tokens > revoke it, then create a new one and keep it only in the `GH_TOKEN` environment variable. Reply CONTINUE when done."
  - Wait for `CONTINUE`.

- [x] **0.5 [V] Baseline build and baseline tag**
  - Do: run `npx vite build` (must succeed). Then `git tag pre-refactor-baseline`.
  - Verify: `git tag --list pre-refactor-baseline` prints `pre-refactor-baseline`.
  - Commit: none.

- [x] **0.6 [A] Guardrails file, progress ledger, gitignore**
  - Create: `.agents/rules/refactoring-guardrails.md` (copy the block in 1.8 EXACTLY, without the outer four-backtick fence); `docs/refactor/PROGRESS.md` containing the header line `# PROGRESS LEDGER (one line per completed step: step id, commit hash, date)`.
  - Modify: `.gitignore`: append the two lines `.baseline/` and `.tmp-verify/`.
  - Verify: `node scripts/verify/exists.cjs .agents/rules/refactoring-guardrails.md docs/refactor/PROGRESS.md`
  - Commit: `refactor(stage1): 0.6 add guardrails, progress ledger, gitignore entries`

- [x] **0.7 [A] Electron-as-Node runner**
  - Create: `scripts/run-in-electron-node.cjs` (4.1), `scripts/verify/electron-node-smoke.cjs` (4.2).
  - Verify: `node scripts/run-in-electron-node.cjs scripts/verify/electron-node-smoke.cjs` prints `OK electron-node <version>`. If it fails with an ABI or "cannot find module" error: STOP and tell the user to run the project's existing rebuild (`npm run postinstall`) manually, then retry.
  - Commit: `refactor(stage1): 0.7 add electron-as-node runner`

- [x] **0.8 [A] Baseline snapshot tool and `.baseline/`**
  - Create: `scripts/refactor/snapshot-baseline.cjs` (4.3).
  - Do: run `node scripts/refactor/snapshot-baseline.cjs`.
  - Verify: `node scripts/verify/exists.cjs .baseline/electron/main.js .baseline/electron/preload.js .baseline/electron/ipc/backup.ipc.js .baseline/src/App.jsx .baseline/bill/bill.html .baseline/package.json`
  - Commit: `refactor(stage1): 0.8 add baseline snapshot tool`

- [x] **0.9 [A] Outline, unused and LOC tools; generate outlines**
  - Create: `scripts/refactor/outline.cjs`, `scripts/refactor/unused.cjs`, `scripts/refactor/loc.cjs` (4.9).
  - Do: run `node scripts/refactor/outline.cjs --all`. It writes one text file per baseline source file into `docs/refactor/outlines/` (about 43 files).
  - Verify: output is `OK outlines <N>` with N at least 40; `node scripts/verify/exists.cjs docs/refactor/outlines/electron__ipc__backup.ipc.js.txt docs/refactor/outlines/src__pages__Settings.jsx.txt`
  - Commit: `refactor(stage1): 0.9 add refactor tools and baseline outlines`

- [x] **0.10 [A] Harness core**
  - Create: `scripts/verify/harness/fakeElectron.cjs`, `scripts/verify/harness/normalize.cjs`, `scripts/verify/harness/boot.cjs` (4.4), `scripts/verify/run-scenario.cjs` (4.5).
  - Note: `run-scenario.cjs` already seeds `Math.random` and `crypto.randomInt` (deterministic verification codes) and `boot.cjs` already provides `h.record` and `h.readText`. Copy the code exactly.
  - Verify: `node --check scripts/verify/harness/fakeElectron.cjs`, `node --check scripts/verify/harness/normalize.cjs`, `node --check scripts/verify/harness/boot.cjs`, `node --check scripts/verify/run-scenario.cjs`
  - Commit: `refactor(stage1): 0.10 add differential harness core`

- [x] **0.11 [A] Differ, first scenario, boot proof**
  - Create: `scripts/verify/diff-ipc.cjs`, `scripts/verify/coverage-channels.cjs` (4.5), `scripts/verify/scenarios/00-boot.scenario.cjs` (4.10), `scripts/verify/scenarios/coverage-exclusions.json` containing `{}`, and `scripts/verify/check-boot-count.cjs`:
    ```js
    'use strict';
    const fs = require('fs'); const os = require('os'); const path = require('path');
    const j = JSON.parse(fs.readFileSync(path.join(os.tmpdir(), 'gympro-diff', '00-boot.scenario.cjs.base.json'), 'utf8'));
    if (j.bootChannels.length !== 82) { console.error('boot channels: ' + j.bootChannels.length); process.exit(1); }
    console.log('OK boot-count 82');
    ```
  - Do: run the verify commands below. If baseline boot fails, read the printed `fatal`. The cause is a missing stub in `fakeElectron.cjs` (an Electron API that `main.js` or an ipc file calls). Add ONLY that stub to `fakeElectron.cjs`. Maximum 3 attempts, then STOP and report the exact error.
  - Verify (in order): `node scripts/verify/diff-ipc.cjs --only=00 --self` then `node scripts/verify/diff-ipc.cjs --only=00` then `node scripts/verify/check-boot-count.cjs`. Expected last line of the third: `OK boot-count 82`.
  - Commit: `refactor(stage1): 0.11 add differ and boot scenario`

- [x] **0.12 [A] IPC contract file and frozen hashes**
  - Create: `docs/refactor/ipc-contract.json` with exactly this content:
    ```json
    {
      "channels": [
        "alerts:getExpiringSoon","alerts:getExpired","alerts:getCounts","alerts:getAll",
        "notifications:getAll","notifications:getTodayBirthdays",
        "auth:checkOwnerExists","auth:setupOwner","auth:login","auth:verifyPin","auth:verifyCredentialsPin","auth:resetPassword","auth:getUsers","auth:createAdmin","auth:deleteUser",
        "backup:exportFull","backup:restoreFull","backup:create","backup:restore","backup:getAutoBackupsList","backup:getBackupPath","backup:openBackupFolder","backup:retryPendingSync","backup:getBackupInfo","backup:getTelegramConfig","backup:saveTelegramConfig","backup:sendVerificationCode","backup:confirmVerificationCode","backup:disconnectTelegram","backup:testTelegram","system:openExternal","backup:exportClientsCsv","backup:exportFinancialsCsv","backup:exportJson","backup:importJson","backup:factoryReset",
        "bodyProgress:getByClient","bodyProgress:add","bodyProgress:delete",
        "clients:getAll","clients:getStats","clients:getById","clients:getPayments","clients:create","clients:update","clients:delete","clients:uploadPhoto","clients:deletePhoto","clients:removePhoto","clients:getTodayBirthdays","clients:settleDebt",
        "expenses:getAll","expenses:create","expenses:delete",
        "packages:getAll","packages:getById","packages:create","packages:update","packages:toggleActive","packages:delete",
        "payments:getAll","payments:getByClient",
        "print:receipt",
        "reports:getSummary","reports:getDashboardMetrics","reports:getClientDistribution","reports:getHistoricalMonthlyData",
        "settings:getWhatsAppTemplates","settings:saveWhatsAppTemplates",
        "shell:openExternal",
        "subscriptions:create","subscriptions:renew","subscriptions:freeze","subscriptions:unfreeze","subscriptions:checkIn","checkin:create","subscriptions:getHistory","subscriptions:update","subscriptions:delete",
        "updater:check","updater:download","updater:quitAndInstall"
      ]
    }
    ```
    plus `scripts/verify/ipc-contract.cjs`, `scripts/verify/frozen-hashes.cjs` (4.6).
  - Do: run `node scripts/verify/frozen-hashes.cjs --write`.
  - Verify: `node scripts/verify/frozen-hashes.cjs` prints `OK frozen-hashes 11`; `node scripts/run-in-electron-node.cjs scripts/verify/ipc-contract.cjs` prints `OK ipc-contract 82 channels`.
  - Commit: `refactor(stage1): 0.12 add IPC contract and frozen hashes`

- [x] **0.13 [A] Layer checker, long-dash checker, config**
  - Create: `scripts/verify/layers.cjs`, `docs/refactor/layers-enforced.json` (4.7), `scripts/verify/no-long-dash.cjs` (4.2).
  - Verify: `node scripts/verify/layers.cjs` prints `OK layers`; `node scripts/verify/no-long-dash.cjs` prints `OK no-long-dash`.
  - Commit: `refactor(stage1): 0.13 add layer and long-dash checkers`

- [x] **0.14 [A] Gate runner**
  - Create: `scripts/verify/gate.cjs` (4.8).
  - Verify: `node scripts/verify/gate.cjs fast` ends with `GATE PASSED fast`; `node scripts/verify/gate.cjs main --only=00` ends with `GATE PASSED main`.
  - Commit: `refactor(stage1): 0.14 add gate runner`

### Recon (FACTS). Antigravity reads the baseline and writes ground truth into `docs/refactor/FACTS.md`. Later steps rely on it. Write facts only (file, function, line, exact strings). No opinions, no code changes.

- [x] **0.15 [V] FACTS F1 to F3 (module wiring)**
  - Create: `docs/refactor/FACTS.md` with headings `## F1`, `## F2`, ... `## F17` (each initially containing the word TODO; F1 to F11 are filled in Phase 0, F12 to F15 in Step 10.1, F16 in Step 5.1, F17 in Step 6.1), and `scripts/verify/facts-complete.cjs`:
    ```js
    'use strict';
    // usage: node scripts/verify/facts-complete.cjs --through=F11   |   --only=F16
    const fs = require('fs'); const path = require('path');
    const t = fs.readFileSync(path.resolve(__dirname, '..', '..', 'docs', 'refactor', 'FACTS.md'), 'utf8');
    const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
    const arg = (process.argv.find((a) => a.startsWith('--through=')) || '--through=F11').slice(10);
    const last = only ? parseInt(only.slice(1), 10) : parseInt(arg.slice(1), 10);
    const first = only ? last : 1;
    const bad = [];
    for (let n = first; n <= last; n += 1) {
      const m = t.match(new RegExp('## F' + n + '\\b[\\s\\S]*?(?=\\n## F|$)'));
      if (!m || /TODO/.test(m[0]) || m[0].length < 120) bad.push('F' + n);
    }
    if (bad.length) { console.error('FACTS INCOMPLETE: ' + bad.join(', ')); process.exit(1); }
    console.log('OK facts ' + (only ? 'F' + last : 'through F' + last));
    ```
  - Read: `.baseline/electron/main.js` (all 137 lines), `.baseline/electron/db.js` (all), outlines of every `electron/ipc/*.ipc.js`.
  - Do: fill **F1** (for each of the 14 ipc modules: how it is exported, for example `module.exports = function registerX(...)`, and the exact line in `main.js` that calls it, in call order), **F2** (what `db.js` exports and how each ipc file imports the db: `require('../db')` and which name), **F3** (the exact startup sequence in `main.js` as a numbered list with line numbers: single instance lock, `app.whenReady`, `initSchema()`, ipc registrations, `createWindow`, updater setup, anything else; note every `setInterval`/`setTimeout` and any `app.on(...)` handler).
  - Verify: `node scripts/verify/facts-complete.cjs --through=F3` prints `OK facts through F3`.
  - Commit: `refactor(stage1): 0.15 FACTS F1-F3`

- [x] **0.16 [V] FACTS F4 (startup pipeline map)**
  - Read: `.baseline/electron/db.js`, `.baseline/electron/schema.js`, `docs/refactor/outlines/electron__schema.js.txt`.
  - Do: fill **F4**: for each of the 9 pipeline steps in 2.6 write: file, function name or inline block, line range, whether it runs at `require('./db')` time or inside `initSchema()`, and its position in the real execution order (1..N). Also list EVERY call site of `syncAllSubscriptionStatuses` (startup and runtime, with file and line) and the exact strings used for subscription `status` values and `freeze_mode` values.
  - Verify: `node scripts/verify/facts-complete.cjs --through=F4`
  - Commit: `refactor(stage1): 0.16 FACTS F4`

- [x] **0.17 [V] FACTS F5 to F7 (RBAC, return shapes, preload)**
  - Read: `.baseline/electron/ipc/auth.ipc.js`, owner-check lines listed in 2.2 and 2.5 (subscriptions L714-L740, clients L725-L745, expenses L53-L65, packages L23-L113, backup lines listed), `.baseline/electron/preload.js` (all 167 lines).
  - Do: fill **F5**: how the caller role reaches each handler (argument, or looked up from DB by user id), the EXACT check expression (for example `if (role !== 'owner')`), and the EXACT denial return value or thrown error text, for each owner-only channel. Fill **F6**: the return-shape convention per ipc file (for example `{ success: true, data }`, bare arrays, thrown errors), with one example per file. Fill **F7**: the full `window.electronAPI` namespace layout from preload (namespace name -> method -> channel -> argument order, including every alias in 2.3).
  - Verify: `node scripts/verify/facts-complete.cjs --through=F7`
  - Commit: `refactor(stage1): 0.17 FACTS F5-F7`

- [x] **0.18 [V] FACTS F8 to F11 (print assets, backup map, Telegram, timers)**
  - Read: `.baseline/electron/ipc/print.ipc.js` (all), `electron-builder.yml`, `.baseline/electron/ipc/backup.ipc.js` L1-L537 and L538-L1357 outline, any timers.
  - Do: fill **F8**: exact expressions that resolve `bill/bill.html` and `bill/logo.png` in dev and when packaged, and what `electron-builder.yml` copies (`files`, `extraResources`). Fill **F9** (BACKUP MAP): every top-level function/constant in `backup.ipc.js` L1-L537 and between handlers: name, line range, one-line purpose, and the target module from this table: Telegram HTTP/multipart -> `integrations/telegram/telegramHttp.js`; backup folder/paths -> `services/backup/backupPaths.js`; zip create/restore -> `zipBackup.service.js`; auto-backup logic -> `autoBackup.service.js`; timer start -> `backupScheduler.js`; offline queue/pending sync -> `telegramQueue.service.js`; Telegram config/verification -> `telegramConfig.service.js`; CSV -> `exportCsv.service.js`; JSON import/export -> `jsonData.service.js`; factory reset -> `factoryReset.service.js`; SQL helpers -> `repositories/backupData.repo.js`. Fill **F10**: how online/offline is detected (HTTP probe, dns, `net.isOnline`), where the pending queue is stored (settings keys or files), and the exact rule that selects the single newest file. Fill **F11**: every timer or scheduler started at boot (file, line, interval) and what triggers the 24h automatic backup.
  - Verify: `node scripts/verify/facts-complete.cjs --through=F11`
  - Commit: `refactor(stage1): 0.18 FACTS F8-F11`

### Scenarios (Antigravity reads preload and handlers, then writes each scenario). Follow 1.10. Each scenario: Verify = `node scripts/verify/diff-ipc.cjs --only=<NN> --self` then `node scripts/verify/diff-ipc.cjs --only=<NN>`; both must end with `OK diff-ipc ...`. Roles are passed the way FACTS F5 says.

- [x] **0.19 [A] Scenario 01-legacy-startup**
  - Create: `scripts/verify/scenarios/01-legacy-startup.scenario.cjs` (code in 4.10, adapted per its instructions using F4).
  - Verify: as above with `--only=01`. Additionally open `%TEMP%\gympro-diff\01-legacy-startup.scenario.cjs.base.json` (path printed by the differ on failure) and confirm `dumps["after-legacy-boot"].users` has role `owner` for id 1 and `reception` for ids 2 and 3, and all `subscriptions.status` values are only the strings F4 lists (no `OVERDUE`). Write a one-line confirmation in the report.
  - Commit: `refactor(stage1): 0.19 scenario 01-legacy-startup`

- [x] **0.20 [A] Scenario 02-auth**
  - Read: `.baseline/electron/ipc/auth.ipc.js` (all), preload L20-L28.
  - Create: `02-auth.scenario.cjs`. Cases (in this order, `h.dump` after groups): checkOwnerExists (before and after setup); setupOwner (valid; second call after owner exists; missing fields); login (correct, wrong password, unknown user, empty); verifyPin (correct, wrong); verifyCredentialsPin (correct, wrong); resetPassword (via PIN, wrong PIN); getUsers; createAdmin (as owner id 1; as reception; duplicate username; empty fields; assert created role is `reception`); login as the new staff; deleteUser (reception user as owner; id 1 as owner; any user as reception; unknown id).
  - Commit: `refactor(stage1): 0.20 scenario 02-auth`

- [x] **0.21 [A] Scenario 03-packages**
  - Read: `.baseline/electron/ipc/packages.ipc.js` (all), preload L31-L37, L56, L58.
  - Create: `03-packages.scenario.cjs`. Cases: getAll; getById (existing, missing); create (owner valid; reception; invalid price; empty title); update (owner, reception, missing id); toggleActive (owner, reception); delete (owner, reception, package referenced by a subscription created via `h.sql`); getAll after each group; `h.dump`.
  - Commit: `refactor(stage1): 0.21 scenario 03-packages`

- [x] **0.22 [A] Scenario 04-clients**
  - Read: `.baseline/electron/ipc/clients.ipc.js` L1-L998 (use the outline), preload L40-L59.
  - Create: `04-clients.scenario.cjs`. Cases: create (full fields; minimal required; duplicate phone if the code checks it; invalid weight; with initial subscription fields if the handler supports them); getAll (no args and every filter/search/sort argument form the preload and `Clients.jsx` use: read `.baseline/src/pages/Clients.jsx` L330-L400); getById (existing, missing); update; getStats; getPayments; getTodayBirthdays (create a client whose birth date is today using `h.day(0)` month and day); uploadPhoto (use `h.tmpFile('p.png', Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'))`), then `h.tree('after-photo')`; removePhoto; deletePhoto; settleDebt (partial, exact, over-payment, zero, client without debt; set up debt with `h.sql('UPDATE clients SET remaining_debt = ? WHERE id = ?', ...)`); delete (as owner, as reception). `h.dump` after each group.
  - Commit: `refactor(stage1): 0.22 scenario 04-clients`

- [x] **0.23 [A] Scenario 05-subscriptions-money (I9)**
  - Read: `.baseline/electron/ipc/subscriptions.ipc.js` L17-L117, L117-L225, L429-L840, preload L61-L72.
  - Create: `05-subscriptions-money.scenario.cjs`. Build 4 clients first. Matrix of `subscriptions:create`: for each of the 3 seeded packages x payment (paid in full, partial, zero) x (immediate start, deferred/pending activation if supported, explicit start date in the past, explicit start date in the future): at least 14 combinations. Then `subscriptions:renew` (active, expired, deferred, with extra payment, with discount if supported), `subscriptions:update` (change price, paid amount, dates, package; invalid values), `subscriptions:getHistory`, `subscriptions:checkIn` and `checkin:create` (active client, expired client, frozen client, same client twice), `subscriptions:delete` (as owner, as reception). Call `clients:getById` after every mutation group to capture `remaining_debt`, `start_date`, `end_date`, `status`. At least 40 `h.call` lines in total. `h.dump` after every group.
  - Commit: `refactor(stage1): 0.23 scenario 05-subscriptions-money`

- [x] **0.24 [A] Scenario 06-subscriptions-freeze (I9)**
  - Read: `.baseline/electron/ipc/subscriptions.ipc.js` L225-L348, `.baseline/electron/schema.js` sync function, FACTS F4.
  - Create: `06-subscriptions-freeze.scenario.cjs`. Cases: freeze timed (3 days, 30 days), freeze indefinite, freeze an already frozen subscription, freeze an expired subscription, freeze with and without reason; unfreeze immediately, unfreeze after back-dating `frozen_on` with `h.sql` to `h.day(-7)`, unfreeze a timed freeze early, unfreeze a non-frozen subscription. Time travel for the auto-unfreeze: set a timed freeze with `freeze_end_date` = `h.day(-1)` via `h.sql`, then call every handler that F4 lists as a runtime caller of `syncAllSubscriptionStatuses`, then `clients:getById` and `h.dump`. Capture `end_date` shifts and `status` after every step.
  - Commit: `refactor(stage1): 0.24 scenario 06-subscriptions-freeze`

- [x] **0.25 [A] Scenario 07-payments-expenses-body**
  - Read: `payments.ipc.js`, `expenses.ipc.js`, `bodyProgress.ipc.js` (all, 178 lines), preload L75-L86.
  - Create: `07-payments-expenses-body.scenario.cjs`. Cases: payments getAll and getByClient (with payments produced by earlier subscription and settleDebt calls inside this same scenario); expenses create (valid, invalid, negative), getAll (every filter argument form), delete (owner, reception, missing id); bodyProgress add (valid, invalid), getByClient, delete.
  - Commit: `refactor(stage1): 0.25 scenario 07-payments-expenses-body`

- [x] **0.26 [A] Scenario 08-alerts-reports**
  - Read: `alerts.ipc.js` (all), `reports.ipc.js` (all), preload L89-L102, `.baseline/src/pages/Dashboard.jsx` L60-L80, `Reports.jsx` L35-L60.
  - Create: `08-alerts-reports.scenario.cjs`. Seed through handlers and `h.sql`: subscriptions ending today, +1, +3, +7, +8 days, expired yesterday and 30 days ago, a frozen one, clients with birthday today and tomorrow, payments back-dated to the previous 3 months (`UPDATE payments SET paid_at = ...`), expenses in 3 months. Call all 4 `alerts:*`, both `notifications:*`, and all 4 `reports:*` (with every argument form: no args, year, month, range, as used by `Reports.jsx` and `HistoricalArchive.jsx` L20-L65).
  - Commit: `refactor(stage1): 0.26 scenario 08-alerts-reports`

- [x] **0.27 [A] Scenario 09-settings-misc**
  - Read: `settings.ipc.js`, `shell.ipc.js`, `.baseline/src/utils/whatsapp.js` L225-L243.
  - Create: `09-settings-misc.scenario.cjs`. Cases: getWhatsAppTemplates (defaults on fresh db), save (valid, partial, empty), get again; `shell:openExternal` (https URL, http URL, invalid scheme, empty). Record `callLog` entries for `shell.openExternal`.
  - Commit: `refactor(stage1): 0.27 scenario 09-settings-misc`

- [x] **0.28 [A] Scenario 10-print (I10)**
  - Read: `.baseline/electron/ipc/print.ipc.js` (all 186 lines), preload L127, receipt payload construction at `.baseline/src/pages/ClientProfile.jsx` L290-L320 and L920-L940, `.baseline/src/pages/Clients.jsx` L600-L640.
  - Create: `10-print.scenario.cjs`. Build a client and subscription, then call `print:receipt` with payloads shaped exactly as the renderer builds them: fully paid; with remaining debt; Arabic name; long names; missing optional fields; zero amount. The harness records `win*.new`, `loadFile`/`loadURL` arguments, `executeJavaScript` arguments and `print` options, so the generated receipt HTML/JS is compared byte for byte.
  - Commit: `refactor(stage1): 0.28 scenario 10-print`

- [x] **0.29 [A] Scenario 11-backup-local**
  - Read: `backup.ipc.js` L538-L740 (outline), F9, F10.
  - Create: `11-backup-local.scenario.cjs`. Cases (each as owner and as reception): `backup:create`; `backup:getAutoBackupsList`; `backup:getBackupPath`; `backup:getBackupInfo`; `backup:openBackupFolder`; `backup:exportFull` (queue a save path with `h.dialogs({ save: [h.tmpPath('full.zip')] })`; also canceled dialog); modify data via `h.sql`, then `backup:restore` of the created backup and `backup:restoreFull` of the exported zip (queue open dialog); verify data rolled back with `clients:getAll` (the handler may swap the db file: wrap dumps after restore in try/catch and record the error text). `h.tree` after each backup action.
  - Commit: `refactor(stage1): 0.29 scenario 11-backup-local`

- [x] **0.30 [A] Scenarios 12-telegram-queue and 12b-auto-backup-boot (I11)**
  - Read: `backup.ipc.js` L717-L955, F10, F11.
  - Create: `12-telegram-queue.scenario.cjs`: saveTelegramConfig (owner, reception, invalid), getTelegramConfig, testTelegram (online ok; `h.netHandler(() => ({ status: 200, body: '{"ok":false}' }))`; offline via `h.offline(true)`), sendVerificationCode and confirmVerificationCode (the code is deterministic because `Math.random` is seeded; read it back from `ctl.netLog` if needed and pass it in; also a wrong code), disconnectTelegram. Queue test: `h.offline(true)`, run `backup:create` 5 times, `h.offline(false)`, call `backup:retryPendingSync`; the recorded `netLog` MUST show exactly one upload of the single newest file. Create `12b-auto-backup-boot.scenario.cjs` (object form with `seed(db, ctl)`): pre-populate the `settings` keys F10/F11 name (Telegram config and an old last-backup timestamp) so the boot-time or timer-driven automatic backup runs; one variant online. If boot does not trigger automatic backup at all (F11), record that fact and keep a minimal scenario.
  - Commit: `refactor(stage1): 0.30 scenarios 12 telegram queue and auto backup`

- [x] **0.31 [A] Scenario 13-backup-data-io**
  - Read: `backup.ipc.js` L955-L1357 (outline).
  - Create: `13-backup-data-io.scenario.cjs`. Cases: `system:openExternal` (valid and invalid URL); `backup:exportClientsCsv` and `backup:exportFinancialsCsv` (queue save path, then `h.record('csv', h.readText(path))` to compare file contents; also canceled dialog; as reception); `backup:exportJson` (read file content); `backup:importJson` (the exported file after changing data; a malformed JSON file; a JSON missing tables; as reception); `backup:factoryReset` LAST (as reception first, then as owner) followed by `h.dump` in try/catch and `clients:getAll`.
  - Commit: `refactor(stage1): 0.31 scenario 13-backup-data-io`

- [x] **0.32 [A] Scenario 14-updater-events (I7, I11)**
  - Read: `updater.ipc.js` (all), `.baseline/electron/main.js` L60-L100.
  - Create: `14-updater-events.scenario.cjs`. Call `updater:check`, `updater:download`, `updater:quitAndInstall` via `h.call`. Then emit with `h.emitUpdater`: `'checking-for-update'`; `'update-available', { version: '9.9.9', releaseNotes: 'notes' }`; `'update-not-available'`; `'download-progress', { percent: 42.5 }`; `'update-downloaded'`; `'error', new Error('boom')`. The `callLog` then contains the six `win1.webContents.send` entries with their payloads (event names in 2.4), compared against baseline.
  - Commit: `refactor(stage1): 0.32 scenario 14-updater-events`

- [x] **0.33 [A] Scenario 15-rbac-reception (I3)**
  - Read: FACTS F5.
  - Create: `15-rbac-reception.scenario.cjs`. Create one owner, one reception user, one client, one subscription, one expense, one package through handlers. For EVERY owner-only channel (2.2 and 2.5: `subscriptions:delete`, `clients:delete`, `expenses:delete`, `packages:create|update|toggleActive|delete`, `auth:createAdmin|deleteUser`, and the backup owner-only list: `backup:exportFull|restoreFull|create|restore|exportClientsCsv|exportFinancialsCsv|exportJson|importJson|factoryReset`): call as `reception` first (denied; record exact denial shape), then as owner. Also call 8 non-owner-only channels as reception (allowed).
  - Commit: `refactor(stage1): 0.33 scenario 15-rbac-reception`

- [x] **0.34 [A] Full coverage run**
  - Do: run `node scripts/verify/diff-ipc.cjs` (all scenarios, no `--only`), then `node scripts/verify/coverage-channels.cjs`. If channels are missing, extend the appropriate scenario (never write a channel into the exclusion file unless calling it would terminate the harness; then add `"<channel>": "<reason>"` to `coverage-exclusions.json`).
  - Verify: `node scripts/verify/coverage-channels.cjs` prints `OK coverage 82/82 channels (0 excluded)` (or the exclusion count with reasons listed).
  - Commit: `refactor(stage1): 0.34 full channel coverage`

- [x] **0.35 [V] Determinism and full baseline gate**
  - Do: `node scripts/verify/diff-ipc.cjs --self` (baseline vs baseline, all scenarios), then `node scripts/verify/gate.cjs main`. If any scenario differs against itself, it is nondeterministic: find the unstable value in the diff path, fix the SCENARIO (use `h.day`, fixed inputs) or add a pattern to `normalize.cjs`. Never loosen comparison otherwise.
  - Verify: both commands end with `OK diff-ipc` / `GATE PASSED main`.
  - Commit: `refactor(stage1): 0.35 harness determinism verified`

- [x] **0.36 [A] Smoke checklist document**
  - Create: `docs/refactor/SMOKE-CHECKLIST.md` (copy Appendix B of this plan verbatim).
  - Verify: `node scripts/verify/exists.cjs docs/refactor/SMOKE-CHECKLIST.md`
  - Commit: `refactor(stage1): 0.36 add smoke checklist`

- [x] **0.37 [H] Human: baseline smoke and harness freeze**
  - Print Appendix B. The user runs the real app once (`npm run dev`, by hand) and confirms the baseline works. Reply `CONTINUE`.
  - Then: `git tag harness-ready`. From now on scenario files are append-only (1.10 rule 7).

---

## PHASE 1: BACKEND FOUNDATIONS (core, startup pipeline, bootstrap)

Rule for `[M]` steps in this phase: the moved function body is copied character for character; the original file keeps a one-line call (`require('./core/db/migrations/00N-name').up(db)` style, using the same `db` object). If the original code used closure variables (a helper, `db`, a constant), pass them as function parameters and list them in the step report. Verify is always `G-MAIN:00` and `G-MAIN:01` for migration steps (boot and legacy-startup scenarios), then the full `G-MAIN` at the phase exit.

- [x] **1.1 [A] Core clock, events, startup gates, roles**
  - Create: `electron/core/clock.js`:
    ```js
    'use strict';
    // Single time source. Stage 1: system clock. Stage 2 swaps in a tamper-aware monotonic clock.
    function now() { return new Date(); }
    function nowIso() { return new Date().toISOString(); }
    function today() { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
    module.exports = { now, nowIso, today };
    ```
    `electron/core/events.js`:
    ```js
    'use strict';
    const { EventEmitter } = require('events');
    const bus = new EventEmitter();
    const EVENTS = Object.freeze({ APP_LAUNCHED: 'app:launched', BACKUP_DISPATCHED: 'backup:dispatched' });
    module.exports = { bus, EVENTS, emit: (name, payload) => bus.emit(name, payload), on: (name, fn) => bus.on(name, fn) };
    ```
    `electron/bootstrap/startupGates.js`:
    ```js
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
    ```
    `electron/domain/roles.js`:
    ```js
    'use strict';
    const ROLES = Object.freeze({ OWNER: 'owner', RECEPTION: 'reception' });
    const PRIMARY_OWNER_ID = 1;
    function normalizeRole(user) {
      if (!user) return user;
      return Object.assign({}, user, { role: user.id === PRIMARY_OWNER_ID ? ROLES.OWNER : ROLES.RECEPTION });
    }
    module.exports = { ROLES, PRIMARY_OWNER_ID, normalizeRole };
    ```
    `scripts/verify/steps/phase1-core.cjs` (tolerant test, run it again after later Phase 1 steps):
    ```js
    'use strict';
    const fs = require('fs'); const path = require('path'); const assert = require('assert');
    const el = path.resolve(__dirname, '..', '..', '..', 'electron');
    const has = (p) => fs.existsSync(path.join(el, p));
    const req = (p) => require(path.join(el, p));
    if (has('core/clock.js')) { const c = req('core/clock.js'); assert.strictEqual(typeof c.now().getTime(), 'number'); assert.match(c.today(), /^\d{4}-\d{2}-\d{2}$/); }
    if (has('core/events.js')) { const e = req('core/events.js'); let got; e.on('t', (v) => { got = v; }); e.emit('t', 5); assert.strictEqual(got, 5); }
    if (has('domain/roles.js')) { const r = req('domain/roles.js'); assert.strictEqual(r.normalizeRole({ id: 1, role: 'admin' }).role, 'owner'); assert.strictEqual(r.normalizeRole({ id: 2, role: 'owner' }).role, 'reception'); }
    if (has('bootstrap/startupGates.js')) { const g = req('bootstrap/startupGates.js'); g.runStartupGates().then((r) => { assert.strictEqual(r.ok, true); console.log('OK phase1-core'); }); } else console.log('OK phase1-core');
    ```
  - Verify: `node scripts/verify/steps/phase1-core.cjs` prints `OK phase1-core`; `G-FAST`.
  - Commit: `refactor(stage1): 1.1 add core clock, events, startup gates, roles`

- [x] **1.2 [A] `withTransaction`**
  - Create: `electron/core/db/transaction.js`:
    ```js
    'use strict';
    const beforeCommitHooks = [];
    function onBeforeCommit(fn) { beforeCommitHooks.push(fn); }
    function withTransaction(db, fn) {
      const tx = db.transaction((...args) => {
        const result = fn(...args);
        for (const hook of beforeCommitHooks) hook(db);
        return result;
      });
      return tx();
    }
    module.exports = { withTransaction, onBeforeCommit };
    ```
    `scripts/verify/steps/phase1-tx.cjs` (run through the Electron runner): create `better-sqlite3` in-memory db, table `t(v)`; assert a committing `withTransaction` inserts, a throwing one rolls back and rethrows, and a hook registered with `onBeforeCommit` is called once per transaction; print `OK phase1-tx`.
  - Verify: `node scripts/run-in-electron-node.cjs scripts/verify/steps/phase1-tx.cjs` prints `OK phase1-tx`; `G-FAST`.
  - Commit: `refactor(stage1): 1.2 add withTransaction`

- [x] **1.3 [A] Schema DDL module**
  - Read: `.baseline/electron/schema.js` (all CREATE TABLE statements, including the inline `checkins` DDL).
  - Create: `electron/core/db/schema/tables.js` exporting `TABLE_STATEMENTS`: an array of the original SQL strings in the original execution order, copied character for character (template literals stay template literals). Also export `STATEMENT_NAMES` (array of table names, same order).
  - Verify: `node --check electron/core/db/schema/tables.js`; `G-FAST`.
  - Commit: `refactor(stage1): 1.3 add schema DDL module`

- [x] **1.4 [W] `initSchema` uses the DDL module**
  - Modify: `electron/schema.js` only: replace the inline CREATE TABLE statements by a loop over `TABLE_STATEMENTS` that executes them in the same order with the same method (`db.exec` or `db.prepare(...).run()` exactly as before). Keep `initSchema` signature, everything after the table creation, and `module.exports` unchanged.
  - Verify: `G-MAIN:00` and `G-MAIN:01` (schema dumps must be identical).
  - Commit: `refactor(stage1): 1.4 initSchema uses DDL module`

- [x] **1.5 [M] Migration 001: legacy status normalization**
  - Read: F4 entry for pipeline step 1.
  - Create: `electron/core/db/migrations/001-legacy-status.js` exporting `{ id: '001-legacy-status', up }` where `up(db)` is the original block verbatim.
  - Modify: the original file replaces the block with `require('<relative path>/core/db/migrations/001-legacy-status').up(db);` at the same position.
  - Verify: `G-MAIN:00`, `G-MAIN:01`.
  - Commit: `refactor(stage1): 1.5 migration 001 legacy status`

- [x] **1.6 [M] Migration 002: users_v2**
  - Same recipe as 1.5 for pipeline step 2. File: `002-users-v2.js` (`id: '002-users-v2'`).
  - Verify: `G-MAIN:01` (legacy `admin` users table is rebuilt) then `G-MAIN:00`.
  - Commit: `refactor(stage1): 1.6 migration 002 users v2`

- [x] **1.7 [M] Migration 003: single-owner enforcement**
  - Same recipe, pipeline step 3. File: `003-single-owner.js`. The two `UPDATE users SET role ...` statements stay as literal SQL (do not substitute constants).
  - Verify: `G-MAIN:01`, `G-MAIN:02`.
  - Commit: `refactor(stage1): 1.7 migration 003 single owner`

- [x] **1.8 [M] Migration 004: ensureSchemaIntegrity**
  - Same recipe, pipeline step 4. File: `004-schema-integrity.js`. Keep the try/catch per `ALTER TABLE` exactly.
  - Verify: `G-MAIN:00`, `G-MAIN:01` (schema text including added columns must match).
  - Commit: `refactor(stage1): 1.8 migration 004 schema integrity`

- [x] **1.9 [M] Migration 005: VIEW plans**
  - Same recipe, pipeline step 5. File: `005-plans-view.js`.
  - Verify: `G-MAIN:00`.
  - Commit: `refactor(stage1): 1.9 migration 005 plans view`

- [x] **1.10 [M] Migration 006: subscriptions_v2 rebuild**
  - Same recipe, pipeline step 6. File: `006-subscriptions-v2.js`. Keep the transaction and table swap exactly.
  - Verify: `G-MAIN:01`, `G-MAIN:00`.
  - Commit: `refactor(stage1): 1.10 migration 006 subscriptions v2`

- [x] **1.11 [M] Migration 007: sanitizeClientCodes**
  - Same recipe, pipeline step 7. File: `007-client-codes.js`. If the original function is also called elsewhere (F4 call sites), keep an exported function in the new file and import it at every call site.
  - Verify: `G-MAIN:01`, `G-MAIN:04`.
  - Commit: `refactor(stage1): 1.11 migration 007 client codes`

- [x] **1.12 [M] Migration 008: default package seeding**
  - Same recipe, pipeline step 8. File: `008-seed-packages.js`.
  - Verify: `G-MAIN:00`, `G-MAIN:03`.
  - Commit: `refactor(stage1): 1.12 migration 008 seed packages`

- [x] **1.13 [M] `syncAllSubscriptionStatuses` to a service (SQL exempt for now)**
  - Read: F4 (function and every call site).
  - Create: `electron/services/subscriptionSync.service.js` exporting `syncAllSubscriptionStatuses(db)` with the original body verbatim.
  - Modify: original location keeps a thin function with the same name that calls the service function (so every existing call site stays valid); add `"electron/services/subscriptionSync.service.js"` to `backendExempt` in `docs/refactor/layers-enforced.json` (removed in Step 6.25).
  - Verify: `G-MAIN:01`, `G-MAIN:06`.
  - Commit: `refactor(stage1): 1.13 move syncAllSubscriptionStatuses to service`

- [x] **1.14 [A] Startup pipeline**
  - Read: F4.
  - Create: `electron/core/db/startupPipeline.js` exporting the phases F4 identifies. If F4 shows steps run partly at `db.js` require time and partly inside `initSchema()`, export `runOpenPhase(db)` and `runInitPhase(db)`; otherwise a single `runStartupPipeline(db)`. Each phase calls the migration modules (`001` to `008`) and the table creation in EXACTLY the order recorded in F4.
  - Verify: `node scripts/verify/shape.cjs electron/core/db/startupPipeline.js runStartupPipeline` (or the exported names); `G-FAST`.
  - Commit: `refactor(stage1): 1.14 add startup pipeline module`

- [x] **1.15 [W] `db.js` and `schema.js` call the pipeline**
  - Modify: `electron/db.js` and `electron/schema.js` only: replace the remaining inline startup calls by calls to the pipeline phases in the same position. `initSchema` keeps its name, signature and export; `db.js` keeps its exports.
  - Verify: `G-MAIN` (full).
  - Commit: `refactor(stage1): 1.15 db and schema use startup pipeline`

- [x] **1.16 [A] Paths module**
  - Create: `electron/core/paths.js`:
    ```js
    'use strict';
    const path = require('path');
    const { app } = require('electron');
    function getUserDataDir() { return app.getPath('userData'); }
    function getDbPath() { return path.join(getUserDataDir(), 'gym-pro.db'); }
    module.exports = { getUserDataDir, getDbPath };
    ```
  - Verify: `node --check electron/core/paths.js`; `G-FAST`.
  - Commit: `refactor(stage1): 1.16 add paths module`

- [x] **1.17 [M] DB connection module**
  - Read: `.baseline/electron/db.js` connection and pragma block.
  - Create: `electron/core/db/connection.js` exporting `openDatabase()` that returns the opened `better-sqlite3` instance with the exact options and pragmas of the original (WAL), using `getDbPath()`.
  - Modify: `electron/db.js` calls `openDatabase()` where it created the instance. All exports unchanged.
  - Verify: `G-MAIN`.
  - Commit: `refactor(stage1): 1.17 db.js uses connection module`

- [x] **1.18 [M] Updater push events to `bootstrap/updaterEvents.js`**
  - Read: `.baseline/electron/main.js` L60-L100 (6 `webContents.send` events).
  - Create: `electron/bootstrap/updaterEvents.js` exporting `registerUpdaterEvents(autoUpdater, getWindow)` containing the original `autoUpdater.on(...)` handlers verbatim (event names and payloads from 2.4).
  - Modify: `electron/main.js` calls it at the same position.
  - Verify: `G-MAIN:14`.
  - Commit: `refactor(stage1): 1.18 updater events module`

- [x] **1.19 [M] `createWindow` module**
  - Read: `.baseline/electron/main.js` createWindow function.
  - Create: `electron/bootstrap/createWindow.js` exporting `createWindow(...)` (parameters per what the original closes over; list them). Same options, same dev URL `http://localhost:5175`, same packaged path logic.
  - Modify: `electron/main.js`.
  - Verify: `G-MAIN:00`, `G-MAIN:14`; the callLog in both scenarios includes the same `win1.new` options.
  - Commit: `refactor(stage1): 1.19 createWindow module`

- [x] **1.20 [M] IPC registration module**
  - Read: F1 (registration order and call forms).
  - Create: `electron/bootstrap/registerIpc.js` exporting `registerAllIpc(...)` which requires and calls the 14 ipc registrars in EXACTLY the order and with the exact arguments `main.js` uses today.
  - Modify: `electron/main.js` calls `registerAllIpc(...)` at the same position.
  - Verify: `node scripts/run-in-electron-node.cjs scripts/verify/ipc-contract.cjs`; `G-MAIN`.
  - Commit: `refactor(stage1): 1.20 registerIpc module`

- [x] **1.21 [W] Run startup gates in `main.js`**
  - Modify: `electron/main.js` only: right before the window is created (F3), add `const gate = await require('./bootstrap/startupGates').runStartupGates(); if (!gate.ok) { app.quit(); return; }` (make the enclosing function `async` only if it is not already; if it cannot be made async without changing behavior, STOP and report).
  - Verify: `G-MAIN`.
  - Commit: `refactor(stage1): 1.21 run startup gates (empty list)`

- [x] **1.22 [A] Container (lazy composition root)**
  - Create: `electron/bootstrap/container.js`:
    ```js
    'use strict';
    // Composition root. Lazy so that requiring it never opens the DB at load time.
    let instance = null;
    function buildContainer() {
      const db = require('../db'); // F2 records the exact export shape; adapt ONLY this line to it
      const clock = require('../core/clock');
      const events = require('../core/events');
      const repos = {};
      const services = {};
      return { db, clock, events, repos, services };
    }
    function getContainer() {
      if (!instance) instance = buildContainer();
      return instance;
    }
    module.exports = { getContainer };
    ```
    Adapt the `const db = require('../db')` line to the export shape recorded in FACTS F2 (for example `require('../db').db`). Later steps add repositories and services here.
  - Verify: `node --check electron/bootstrap/container.js`; `G-FAST`.
  - Commit: `refactor(stage1): 1.22 add container skeleton`

- [x] **1.23 [V] Phase 1 exit gate**
  - Verify: `G-MAIN` (full) plus `node scripts/verify/steps/phase1-core.cjs`. `main.js` should now be under 80 lines (`node scripts/refactor/loc.cjs`).
  - Do: `git tag phase-1-done`.
  - Commit: none.

- [x] **1.24 [H] Human smoke after Phase 1**
  - Print Appendix B (sections B1 and B2 only). Wait for `CONTINUE`.

---
## PHASE 2: SMALL MODULES (shell, updater, bodyProgress, settings, payments, expenses, packages)

Container registration rule (applies to every module in Phases 2 to 8): the FIRST `[W]` step of a module also edits `electron/bootstrap/container.js`, adding inside `buildContainer()` (before the `return`) lines of this form, and nothing else:
`const { createXRepository } = require('../repositories/x.repo'); repos.x = createXRepository(db);`
`const { createXService } = require('../services/x.service'); services.x = createXService({ db, repos, clock, events });`
(services take one `deps` object; use only the keys they need).

Every `[W]` step in this phase verifies with `G-MAIN:<scenario of that module>` and every phase exit with the full `G-MAIN`.

- [x] **2.1 [A] `domain/permissions.js`**
  - Read: FACTS F5.
  - Create: `electron/domain/permissions.js` exporting pure functions `canDeleteSubscription(role)`, `canDeleteClient(role)`, `canDeleteExpense(role)`, `canManagePackages(role)`, `canManageBackups(role)`, `canManageUsers(role)`. Each returns the boolean of the EXACT expression F5 records (for example `role === 'owner'`; if the baseline compares case-insensitively or with `!==`, replicate that logic, nothing more). Import `ROLES` from `./roles`.
  - Create: `scripts/verify/steps/2.1.cjs` asserting for roles `'owner'`, `'reception'`, `undefined`, `''`, `'OWNER'` that every function returns what the F5 expression returns.
  - Verify: `node scripts/verify/steps/2.1.cjs` prints `OK 2.1`; `G-FAST`.
  - Commit: `refactor(stage1): 2.1 add domain permissions`

- [x] **2.2 [V] `shell.ipc.js` and `updater.ipc.js` are already thin**
  - Read: both files (47 lines total).
  - Do: confirm they contain no SQL, no `fs`, no business logic. Add `"electron/ipc/shell.ipc.js"` and `"electron/ipc/updater.ipc.js"` to `ipcEnforced` in `layers-enforced.json`. No code change.
  - Verify: `G-MAIN:09`, `G-MAIN:14`.
  - Commit: `refactor(stage1): 2.2 mark shell and updater ipc as compliant`

### bodyProgress (50 LOC, 3 channels)
- [x] **2.3 [A] bodyProgress repository and service**
  - Read: `.baseline/electron/ipc/bodyProgress.ipc.js` (all).
  - Create: `electron/repositories/bodyProgress.repo.js` (R-REPO; methods for the 3 handlers' SQL, for example `listByClient`, `insert`, `remove`), `electron/services/bodyProgress.service.js` (R-SERVICE; methods `getByClient`, `add`, `delete`).
  - Verify: `node scripts/verify/shape.cjs electron/repositories/bodyProgress.repo.js createBodyProgressRepository <methods>`; `node scripts/verify/shape.cjs electron/services/bodyProgress.service.js createBodyProgressService getByClient,add,delete`; `G-FAST`.
  - Commit: `refactor(stage1): 2.3 add bodyProgress repo and service`
- [x] **2.4 [W] Wire `bodyProgress:getByClient`, `bodyProgress:add`, `bodyProgress:delete`** (R-WIRE, one handler at a time, container registration in the first). Verify: `G-MAIN:07`. Commit: `refactor(stage1): 2.4 wire bodyProgress handlers`
- [x] **2.5 [R] Clean `bodyProgress.ipc.js`** (R-CLEAN). Add the file to `ipcEnforced`. Verify: `G-MAIN:07`. Commit: `refactor(stage1): 2.5 clean bodyProgress ipc`

### settings (62 LOC, 2 channels: WhatsApp templates)
- [x] **2.6 [A] appSettings repository and settings service**
  - Read: `.baseline/electron/ipc/settings.ipc.js` (all), F2.
  - Create: `electron/repositories/appSettings.repo.js` (generic `getValue(key)`, `setValue(key, value)` that execute the same SQL on the `settings` table as the handlers, plus any template-specific statements as they exist), `electron/services/settings.service.js` (`getWhatsAppTemplates`, `saveWhatsAppTemplates` with the original defaults and merge logic verbatim).
  - Verify: shape checks for both files; `G-FAST`.
  - Commit: `refactor(stage1): 2.6 add appSettings repo and settings service`
- [x] **2.7 [W] Wire `settings:getWhatsAppTemplates`, then `settings:saveWhatsAppTemplates`.** Verify: `G-MAIN:09`. Commit: `refactor(stage1): 2.7 wire settings handlers`
- [x] **2.8 [R] Clean `settings.ipc.js`**, add to `ipcEnforced`. Verify: `G-MAIN:09`. Commit: `refactor(stage1): 2.8 clean settings ipc`

### payments (63 LOC, 2 channels)
- [x] **2.9 [A] payments repo and service** (files `payments.repo.js`, `payments.service.js`; `getAll`, `getByClient`). Read `.baseline/electron/ipc/payments.ipc.js`. Verify: shape checks; `G-FAST`. Commit: `refactor(stage1): 2.9 add payments repo and service`
- [x] **2.10 [W] Wire `payments:getAll`, `payments:getByClient`.** Verify: `G-MAIN:07`. Commit: `refactor(stage1): 2.10 wire payments handlers`
- [x] **2.11 [R] Clean `payments.ipc.js`**, add to `ipcEnforced`. Verify: `G-MAIN:07`. Commit: `refactor(stage1): 2.11 clean payments ipc`

### expenses (65 LOC, 3 channels, delete is owner-only at L55)
- [x] **2.12 [A] expenses repo and service.** Read `.baseline/electron/ipc/expenses.ipc.js`. `expenses.service.js` uses `canDeleteExpense` from `domain/permissions` and returns the exact denial shape F5 records. Verify: shape checks; `G-FAST`. Commit: `refactor(stage1): 2.12 add expenses repo and service`
- [x] **2.13 [W] Wire `expenses:getAll`, `expenses:create`.** Verify: `G-MAIN:07`. Commit: `refactor(stage1): 2.13 wire expenses read and create`
- [x] **2.14 [W] Wire `expenses:delete`.** Verify: `G-MAIN:07` then `G-MAIN:15`. Commit: `refactor(stage1): 2.14 wire expenses delete`
- [x] **2.15 [R] Clean `expenses.ipc.js`**, add to `ipcEnforced`. Verify: `G-MAIN:07`. Commit: `refactor(stage1): 2.15 clean expenses ipc`

### packages (113 LOC, 6 channels, create/update/toggle/delete are owner-only)
- [x] **2.16 [A] packages repo and service.** Read `.baseline/electron/ipc/packages.ipc.js` (all). Service methods: `getAll`, `getById`, `create`, `update`, `toggleActive`, `delete`; owner checks via `canManagePackages` with the exact denial shape. Verify: shape checks; `G-FAST`. Commit: `refactor(stage1): 2.16 add packages repo and service`
- [x] **2.17 [W] Wire `packages:getAll` and `packages:getById`.** Verify: `G-MAIN:03`. Commit: `refactor(stage1): 2.17 wire packages reads`
- [x] **2.18 [W] Wire `packages:create`.** Verify: `G-MAIN:03`, `G-MAIN:15`. Commit: `refactor(stage1): 2.18 wire packages create`
- [x] **2.19 [W] Wire `packages:update`.** Verify: `G-MAIN:03`, `G-MAIN:15`. Commit: `refactor(stage1): 2.19 wire packages update`
- [x] **2.20 [W] Wire `packages:toggleActive`.** Verify: `G-MAIN:03`, `G-MAIN:15`. Commit: `refactor(stage1): 2.20 wire packages toggleActive`
- [x] **2.21 [W] Wire `packages:delete`.** Verify: `G-MAIN:03`, `G-MAIN:15`. Commit: `refactor(stage1): 2.21 wire packages delete`
- [x] **2.22 [R] Clean `packages.ipc.js`**, add to `ipcEnforced`. Verify: `G-MAIN:03`. Commit: `refactor(stage1): 2.22 clean packages ipc`
- [x] **2.23 [V] Phase 2 exit gate.** Verify: `G-MAIN` (full). `git tag phase-2-done`. Commit: none.

---

## PHASE 3: AUTH (`auth.ipc.js`, 213 LOC, 9 channels)

Scenario for verification: `02-auth` (and `15-rbac-reception`, `01-legacy-startup`). Passwords and PINs are hashed with `bcryptjs` (a service may require it; it is not electron). Do not change the hashing cost or the comparison logic.

- [x] **3.1 [A] users repository**
  - Read: `.baseline/electron/ipc/auth.ipc.js` L1-L213.
  - Create: `electron/repositories/users.repo.js` with one method per SQL statement (for example `countOwners`, `findByUsername`, `findById`, `insertUser`, `updatePassword`, `deleteById`, `listAll`, `getPinHash`), R-REPO.
  - Verify: shape check; `G-FAST`.
  - Commit: `refactor(stage1): 3.1 add users repo`
- [x] **3.2 [A] auth service: owner check and setup**
  - Create: `electron/services/auth.service.js` (R-SERVICE) with `checkOwnerExists` (L11) and `setupOwner` (L20) copied verbatim (they use bcrypt; keep it).
  - Verify: shape check; `G-FAST`.
  - Commit: `refactor(stage1): 3.2 auth service owner setup`
- [x] **3.3 [W] Wire `auth:checkOwnerExists`, `auth:setupOwner`** (container registration first). Verify: `G-MAIN:02`. Commit: `refactor(stage1): 3.3 wire auth owner handlers`
- [x] **3.4 [A] auth service: login, verifyPin, verifyCredentialsPin** (L42-L121). Append methods to `auth.service.js`. Keep the exact returned user object shape and all string messages. Verify: `G-FAST`. Commit: `refactor(stage1): 3.4 auth service login and pins`
- [x] **3.5 [W] Wire `auth:login`.** Verify: `G-MAIN:02`. Commit: `refactor(stage1): 3.5 wire auth login`
- [x] **3.6 [W] Wire `auth:verifyPin`.** Verify: `G-MAIN:02`. Commit: `refactor(stage1): 3.6 wire auth verifyPin`
- [x] **3.7 [W] Wire `auth:verifyCredentialsPin`.** Verify: `G-MAIN:02`. Commit: `refactor(stage1): 3.7 wire auth verifyCredentialsPin`
- [ ] **3.8 [A] auth service: resetPassword, getUsers** (L122-L174). Verify: `G-FAST`. Commit: `refactor(stage1): 3.8 auth service reset and list`
- [ ] **3.9 [W] Wire `auth:resetPassword`.** Verify: `G-MAIN:02`. Commit: `refactor(stage1): 3.9 wire auth resetPassword`
- [ ] **3.10 [W] Wire `auth:getUsers`.** Verify: `G-MAIN:02`. Commit: `refactor(stage1): 3.10 wire auth getUsers`
- [ ] **3.11 [A] auth service: createAdmin, deleteUser** (L175-L213). Owner checks use `canManageUsers`. The rule "every account with `id != 1` is `reception`" stays exactly where the baseline applies it (create path); use `ROLES.RECEPTION` only if the baseline wrote the literal `'reception'` (same value). Verify: `G-FAST`. Commit: `refactor(stage1): 3.11 auth service staff management`
- [ ] **3.12 [W] Wire `auth:createAdmin`.** Verify: `G-MAIN:02`, `G-MAIN:15`. Commit: `refactor(stage1): 3.12 wire auth createAdmin`
- [ ] **3.13 [W] Wire `auth:deleteUser`.** Verify: `G-MAIN:02`, `G-MAIN:15`. Commit: `refactor(stage1): 3.13 wire auth deleteUser`
- [ ] **3.14 [R] Clean `auth.ipc.js`** (R-CLEAN), add to `ipcEnforced`. Target under 60 lines. Verify: `G-MAIN` (full: I1, I2, I3, I7, I8). Commit: `refactor(stage1): 3.14 clean auth ipc`
- [ ] **3.15 [V] Phase 3 exit.** `git tag phase-3-done`. Commit: none.

---

## PHASE 4: ALERTS, NOTIFICATIONS, REPORTS

### 4A. alerts.ipc.js (306 LOC; 4 `alerts:*` + 2 `notifications:*`)
Handler map (baseline lines): `alerts:getExpiringSoon` L10-L49, `alerts:getExpired` L50-L199, `alerts:getCounts` L200-L265, `alerts:getAll` L266-L273, `notifications:getAll` L274-L281, `notifications:getTodayBirthdays` L282-L306. Scenario: `08-alerts-reports`.

- [ ] **4.1 [A] alertRules (pure)**
  - Read: `.baseline/electron/ipc/alerts.ipc.js` L1-L306.
  - Create: `electron/domain/alertRules.js` with the pure calculations found in the handlers (days-until-expiry, expiring-soon window, birthday matching by month and day, priority). Functions take the reference date as a parameter (`now`); no `new Date()` with no arguments (the service passes `new Date()`).
  - Verify: `node --check`; `G-FAST`.
  - Commit: `refactor(stage1): 4.1 add alert rules`
- [ ] **4.2 [A] alerts repository** (`alerts.repo.js`, R-REPO; SQL of all 6 handlers). Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 4.2 add alerts repo`
- [ ] **4.3 [A] alerts service** (`alerts.service.js`, R-SERVICE; methods `getExpiringSoon`, `getExpired`, `getCounts`, `getAll`, `notificationsGetAll`, `notificationsGetTodayBirthdays`; uses `alertRules`). Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 4.3 add alerts service`
- [ ] **4.4 [W] Wire `alerts:getExpiringSoon`** (container registration included). Verify: `G-MAIN:08`. Commit: `refactor(stage1): 4.4 wire alerts getExpiringSoon`
- [ ] **4.5 [W] Wire `alerts:getExpired`.** Verify: `G-MAIN:08`. Commit: `refactor(stage1): 4.5 wire alerts getExpired`
- [ ] **4.6 [W] Wire `alerts:getCounts`.** Verify: `G-MAIN:08`. Commit: `refactor(stage1): 4.6 wire alerts getCounts`
- [ ] **4.7 [W] Wire `alerts:getAll`.** Verify: `G-MAIN:08`. Commit: `refactor(stage1): 4.7 wire alerts getAll`
- [ ] **4.8 [W] Wire `notifications:getAll`.** Verify: `G-MAIN:08`. Commit: `refactor(stage1): 4.8 wire notifications getAll`
- [ ] **4.9 [W] Wire `notifications:getTodayBirthdays`.** Verify: `G-MAIN:08`. Commit: `refactor(stage1): 4.9 wire notifications birthdays`
- [ ] **4.10 [R] Clean `alerts.ipc.js`**, add to `ipcEnforced`. Verify: `G-MAIN:08`. Commit: `refactor(stage1): 4.10 clean alerts ipc`

### 4B. reports.ipc.js (252 LOC; 4 channels)
Handler map: `reports:getSummary` L42-L66, `reports:getDashboardMetrics` L67-L125, `reports:getClientDistribution` L126-L154, `reports:getHistoricalMonthlyData` L155-L252 (helpers above L42).

- [ ] **4.11 [A] reports repository** (`reports.repo.js`, R-REPO). Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 4.11 add reports repo`
- [ ] **4.12 [A] reports service** (`reports.service.js`, R-SERVICE; all aggregation and month/label math moves verbatim, including helper functions at the top of the file). Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 4.12 add reports service`
- [ ] **4.13 [W] Wire `reports:getSummary`.** Verify: `G-MAIN:08`. Commit: `refactor(stage1): 4.13 wire reports getSummary`
- [ ] **4.14 [W] Wire `reports:getDashboardMetrics`.** Verify: `G-MAIN:08`. Commit: `refactor(stage1): 4.14 wire reports getDashboardMetrics`
- [ ] **4.15 [W] Wire `reports:getClientDistribution`.** Verify: `G-MAIN:08`. Commit: `refactor(stage1): 4.15 wire reports getClientDistribution`
- [ ] **4.16 [W] Wire `reports:getHistoricalMonthlyData`.** Verify: `G-MAIN:08`. Commit: `refactor(stage1): 4.16 wire reports getHistoricalMonthlyData`
- [ ] **4.17 [R] Clean `reports.ipc.js`**, add to `ipcEnforced`. Verify: `G-MAIN` (full). Commit: `refactor(stage1): 4.17 clean reports ipc`
- [ ] **4.18 [V] Phase 4 exit.** `git tag phase-4-done`. Commit: none.

---
## PHASE 5: CLIENTS (`clients.ipc.js`, 998 LOC, 12 channels)

Scenario for verification: `04-clients` (plus `05-`, `15-`, `10-` at the exit gate). Handler map (baseline lines): helpers L1-L152 (row mapping, photo helpers, code generation, shared queries), `clients:getAll` L153-L315, `clients:getStats` L316-L382, `clients:getById` L383-L497, `clients:getPayments` L498-L513, `clients:create` L514-L693, `clients:update` L694-L724, `clients:delete` L725-L796 (owner check L731), `clients:uploadPhoto` L797-L862, `clients:deletePhoto` L863-L870, `clients:removePhoto` L871-L880, `clients:getTodayBirthdays` L881-L920, `clients:settleDebt` L921-L998.

- [ ] **5.1 [V] CLIENTS-MAP (FACTS F16)**
  - Read: outline `docs/refactor/outlines/electron__ipc__clients.ipc.js.txt`, then `.baseline/electron/ipc/clients.ipc.js` L1-L152.
  - Do: fill the existing heading `## F16` in `FACTS.md` and list every helper/constant in L1-L152 with: name, line range, what it does, and its target: file-system photo helpers -> `integrations/fs/photoStorage.js`; pure debt/total math -> `domain/money.js`; client-code formatting -> `domain/clientCode.js`; SQL helpers -> `clients.repo.js`; everything else -> `clients.service.js`. List which handlers read or write `payments`, `transactions`, `subscriptions`, and which use `db.transaction`.
  - Verify: `node scripts/verify/facts-complete.cjs --only=F16`
  - Commit: `refactor(stage1): 5.1 FACTS F16 clients map`
  - CHECKPOINT: print the F16 map and wait for the user's `CONTINUE`.

- [ ] **5.2 [A] Photo storage integration**
  - Create: `electron/integrations/fs/photoStorage.js` exporting `createPhotoStorage({ userDataDir })` with the file helpers F16 lists (copy/save photo, delete photo, resolve path), code verbatim, `fs` and `path` allowed here.
  - Verify: shape check; `G-FAST`.
  - Commit: `refactor(stage1): 5.2 add photo storage`
- [ ] **5.3 [A] `domain/clientCode.js` and `domain/money.js`**
  - Create: pure functions found in the handlers (client-code formatting if present; debt total, remaining balance, partial payment, over-payment clamp). Move math verbatim; floating-point expressions stay as written (no rounding changes).
  - Create: `scripts/verify/steps/5.3.cjs` with at least 12 input/output asserts per money function, with expected values computed by hand from the baseline expressions.
  - Verify: `node scripts/verify/steps/5.3.cjs` prints `OK 5.3`; `G-FAST`.
  - Commit: `refactor(stage1): 5.3 add client code and money domain`
- [ ] **5.4 [A] clients repository, reads**
  - Create: `electron/repositories/clients.repo.js` (R-REPO) with the SQL of `getAll`, `getStats`, `getById`, `getPayments`, `getTodayBirthdays` and shared lookups.
  - Verify: shape check; `G-FAST`.
  - Commit: `refactor(stage1): 5.4 clients repo reads`
- [ ] **5.5 [A] clients repository, writes**
  - Modify: append to the same repo file the SQL of `create`, `update`, `delete`, photo path updates, debt update, payment inserts.
  - Verify: shape check; `G-FAST`.
  - Commit: `refactor(stage1): 5.5 clients repo writes`
- [ ] **5.6 [A] clients service, reads**
  - Create: `electron/services/clients.service.js` (R-SERVICE) with `getAll`, `getStats`, `getById`, `getPayments`, `getTodayBirthdays`.
  - Verify: shape check; `G-FAST`.
  - Commit: `refactor(stage1): 5.6 clients service reads`
- [ ] **5.7 [A] clients service, create and update**
  - Modify: append `create` (L514-L693; keep transaction use via `withTransaction`) and `update`.
  - Verify: shape check; `G-FAST`.
  - Commit: `refactor(stage1): 5.7 clients service create update`
- [ ] **5.8 [A] clients service, delete, photos, settleDebt**
  - Modify: append `delete` (owner check via `canDeleteClient`, exact denial shape), `uploadPhoto`, `deletePhoto`, `removePhoto`, `settleDebt`.
  - Verify: shape check; `G-FAST`.
  - Commit: `refactor(stage1): 5.8 clients service delete photos debt`

Wiring (one handler per step, R-WIRE; container registration in 5.9; each Verify is `G-MAIN:04` unless noted):
- [ ] **5.9 [W]** `clients:getAll`. Commit: `refactor(stage1): 5.9 wire clients getAll`
- [ ] **5.10 [W]** `clients:getById`. Commit: `refactor(stage1): 5.10 wire clients getById`
- [ ] **5.11 [W]** `clients:getPayments`. Commit: `refactor(stage1): 5.11 wire clients getPayments`
- [ ] **5.12 [W]** `clients:getStats`. Commit: `refactor(stage1): 5.12 wire clients getStats`
- [ ] **5.13 [W]** `clients:getTodayBirthdays`. Commit: `refactor(stage1): 5.13 wire clients getTodayBirthdays`
- [ ] **5.14 [W]** `clients:create`. Verify: `G-MAIN:04`, `G-MAIN:05`. Commit: `refactor(stage1): 5.14 wire clients create`
- [ ] **5.15 [W]** `clients:update`. Commit: `refactor(stage1): 5.15 wire clients update`
- [ ] **5.16 [W]** `clients:delete`. Verify: `G-MAIN:04`, `G-MAIN:15`. Commit: `refactor(stage1): 5.16 wire clients delete`
- [ ] **5.17 [W]** `clients:uploadPhoto`. Commit: `refactor(stage1): 5.17 wire clients uploadPhoto`
- [ ] **5.18 [W]** `clients:deletePhoto`. Commit: `refactor(stage1): 5.18 wire clients deletePhoto`
- [ ] **5.19 [W]** `clients:removePhoto`. Commit: `refactor(stage1): 5.19 wire clients removePhoto`
- [ ] **5.20 [W]** `clients:settleDebt`. Verify: `G-MAIN:04`, `G-MAIN:05`. Commit: `refactor(stage1): 5.20 wire clients settleDebt`
- [ ] **5.21 [R] Clean `clients.ipc.js`** (R-CLEAN; remove the helpers of L1-L152 that moved), add to `ipcEnforced`. Target under 120 lines. Verify: `G-MAIN` (full). Commit: `refactor(stage1): 5.21 clean clients ipc`
- [ ] **5.22 [V] Phase 5 exit.** `git tag phase-5-done`. Commit: none.

---

## PHASE 6: SUBSCRIPTIONS AND CHECK-IN (`subscriptions.ipc.js`, 840 LOC): highest risk, smallest steps

Scenarios: `05-subscriptions-money` and `06-subscriptions-freeze` after EVERY step in this phase (`G-MAIN:05`, `G-MAIN:06`), plus `15-rbac-reception` for delete. These scenarios are the characterization tests for the money and date math (I9). Handler map: `subscriptions:create` L17-L116, `subscriptions:renew` L117-L224, `subscriptions:freeze` L225-L317, `subscriptions:unfreeze` L318-L347, `subscriptions:checkIn` L348-L428, `checkin:create` L429-L443, `subscriptions:getHistory` L444-L466, `subscriptions:update` L467-L713, `subscriptions:delete` L714-L840 (owner check L723).

- [ ] **6.1 [V] SUBS-MAP (FACTS F17)**
  - Read: outline, then the whole baseline file in 3 passes (L1-L350, L350-L700, L700-L840).
  - Do: fill `## F17`: for each handler list inputs, every SQL statement (table, read/write), every calculation (renewal date, price/paid/remaining, freeze days, shifted end date), side effects on `clients` (`remaining_debt`, `start_date`, `end_date`, `status`), writes to `payments`/`transactions`/`checkins`, use of `db.transaction`, and calls of `syncAllSubscriptionStatuses`.
  - Verify: `node scripts/verify/facts-complete.cjs --only=F17`
  - Commit: `refactor(stage1): 6.1 FACTS F17 subscriptions map`
  - CHECKPOINT: print F17 and wait for `CONTINUE`.

Domain extraction (pure, characterization via scenarios; each step adds functions and a tiny assert file `scripts/verify/steps/6.N.cjs` with at least 10 asserts computed by hand from the baseline expressions):
- [ ] **6.2 [A] `domain/subscriptionRules.js`, renewal and period dates.** Functions take dates/numbers and return dates/numbers (use `utils/dateFormat` helpers if the baseline does). No clock reads. Verify: `node scripts/verify/steps/6.2.cjs`; `G-FAST`. Commit: `refactor(stage1): 6.2 rules renewal dates`
- [ ] **6.3 [A] Same file: freeze math** (timed and indefinite: freeze end date, frozen days). Verify: `node scripts/verify/steps/6.3.cjs`; `G-FAST`. Commit: `refactor(stage1): 6.3 rules freeze`
- [ ] **6.4 [A] Same file: unfreeze math** (days frozen, `end_date` shift; the same formula `syncAllSubscriptionStatuses` uses). Verify: `node scripts/verify/steps/6.4.cjs`; `G-FAST`. Commit: `refactor(stage1): 6.4 rules unfreeze`
- [ ] **6.5 [A] Same file: status derivation** (active/expired/frozen/pending, expired when `end_date` is past). Verify: `node scripts/verify/steps/6.5.cjs`; `G-FAST`. Commit: `refactor(stage1): 6.5 rules status`
- [ ] **6.6 [A] `domain/money.js` additions** (price, paid, remaining, debt delta on create/renew/update/delete). Verify: `node scripts/verify/steps/6.6.cjs`; `G-FAST`. Commit: `refactor(stage1): 6.6 money subscription math`

Persistence and orchestration:
- [ ] **6.7 [A] subscriptions repository, reads** (`subscriptions.repo.js` and `checkins.repo.js`: history, by id, active-by-client, check-in lookups). Verify: shape checks; `G-FAST`. Commit: `refactor(stage1): 6.7 subscriptions repo reads`
- [ ] **6.8 [A] subscriptions repository, writes** (inserts, updates, status updates, client updates, payment and transaction inserts, check-in inserts, delete). Verify: shape checks; `G-FAST`. Commit: `refactor(stage1): 6.8 subscriptions repo writes`
- [ ] **6.9 [A] service: create** (`subscriptions.service.js` created; method `create` in `withTransaction` exactly where the baseline used a transaction; calls rules and money functions in the same order as the inline code). Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 6.9 service create`
- [ ] **6.10 [A] service: renew.** Commit: `refactor(stage1): 6.10 service renew`
- [ ] **6.11 [A] service: freeze.** Commit: `refactor(stage1): 6.11 service freeze`
- [ ] **6.12 [A] service: unfreeze.** Commit: `refactor(stage1): 6.12 service unfreeze`
- [ ] **6.13 [A] service: update, part 1 (validation and calculation of L467-L600).** Move validation and computed values into `updateCompute` inside the service (no SQL). Commit: `refactor(stage1): 6.13 service update compute`
- [ ] **6.14 [A] service: update, part 2 (persistence of L600-L713)** completing `update`. Commit: `refactor(stage1): 6.14 service update persist`
- [ ] **6.15 [A] service: delete** (owner check via `canDeleteSubscription`, exact denial shape; the debt/payment reversal logic verbatim, in a transaction if the baseline used one). Commit: `refactor(stage1): 6.15 service delete`
- [ ] **6.16 [A] service: checkIn, checkin:create, getHistory.** Commit: `refactor(stage1): 6.16 service checkin history`
  - Verify for 6.10 to 6.16 (all `[A]`): shape check on `subscriptions.service.js`; `G-FAST`.

Wiring (R-WIRE, one handler per step; container registration in 6.17; Verify for each: `G-MAIN:05` and `G-MAIN:06`):
- [ ] **6.17 [W]** `subscriptions:create`. Commit: `refactor(stage1): 6.17 wire subscriptions create`
- [ ] **6.18 [W]** `subscriptions:renew`. Commit: `refactor(stage1): 6.18 wire subscriptions renew`
- [ ] **6.19 [W]** `subscriptions:freeze`. Commit: `refactor(stage1): 6.19 wire subscriptions freeze`
- [ ] **6.20 [W]** `subscriptions:unfreeze`. Commit: `refactor(stage1): 6.20 wire subscriptions unfreeze`
- [ ] **6.21 [W]** `subscriptions:checkIn`. Commit: `refactor(stage1): 6.21 wire subscriptions checkIn`
- [ ] **6.22 [W]** `checkin:create`. Commit: `refactor(stage1): 6.22 wire checkin create`
- [ ] **6.23 [W]** `subscriptions:getHistory`. Commit: `refactor(stage1): 6.23 wire subscriptions getHistory`
- [ ] **6.24 [W]** `subscriptions:update`. Commit: `refactor(stage1): 6.24 wire subscriptions update`
- [ ] **6.25 [W]** `subscriptions:delete` (also run `G-MAIN:15`). Commit: `refactor(stage1): 6.25 wire subscriptions delete`
- [ ] **6.26 [W] `subscriptionSync.service.js` uses domain rules and repository**
  - Modify: `electron/services/subscriptionSync.service.js`: replace inline date math with the functions of 6.3, 6.4, 6.5 and inline SQL with repository methods (same statements, same order). Remove its entry from `backendExempt`.
  - Verify: `G-MAIN:01`, `G-MAIN:06`, then `G-MAIN` (full).
  - Commit: `refactor(stage1): 6.26 sync service uses domain and repo`
- [ ] **6.27 [R] Clean `subscriptions.ipc.js`**, add to `ipcEnforced`. Target under 120 lines. Verify: `G-MAIN` (full). Commit: `refactor(stage1): 6.27 clean subscriptions ipc`
- [ ] **6.28 [H] Human smoke after Phase 6** (Appendix B1, B2, B3, B4). Then `git tag phase-6-done`.

---

## PHASE 7: PRINTING AND RECEIPT ASSETS (`print.ipc.js`, 186 LOC)

Scenario: `10-print` (the recorded `BrowserWindow` calls contain the generated HTML/JS and file paths). `bill/bill.html` and `bill/logo.png` must remain byte-identical (frozen hashes).

- [ ] **7.1 [V] Re-read F8 and `print.ipc.js`.** Do: confirm F8 lists the exact path expressions. Fix F8 if wrong. Verify: `node scripts/verify/facts-complete.cjs --through=F11`. Commit: `refactor(stage1): 7.1 confirm print facts`
- [ ] **7.2 [A] `core/resourcePaths.js`**
  - Create: `electron/core/resourcePaths.js` exporting `getBillAssetPath(fileName, env)` where `env = { isPackaged, resourcesPath, appPath }` defaults to the real values (`app.isPackaged`, `process.resourcesPath`, `app.getAppPath()`). It returns EXACTLY what the baseline expression in F8 returns, for dev and packaged modes.
  - Create: `scripts/verify/steps/7.2.cjs` asserting for `bill.html` and `logo.png`, in both modes with fake env values, that the result equals the F8 expression evaluated by hand.
  - Verify: `node scripts/verify/steps/7.2.cjs` prints `OK 7.2`; `G-FAST`.
  - Commit: `refactor(stage1): 7.2 add resource paths`
- [ ] **7.3 [A] `printing/receiptTemplate.js` (pure)**
  - Create: exports `buildReceiptHtml(templateHtml, receiptData, logoDataUri)` (and any helper the baseline uses to substitute fields), code verbatim from `print.ipc.js`, no `fs`, no `electron`.
  - Verify: shape-style `node --check`; `G-FAST`.
  - Commit: `refactor(stage1): 7.3 add receipt template`
- [ ] **7.4 [A] `printing/brandingProvider.js`**
  - Create: `getBranding()` returning a plain object with the exact values the baseline hardcodes (gym name, phone, footer text as they appear in the handler or `bill.html`). It adds NOTHING new (no `Powered by Gym Pro` yet: that is Stage 2).
  - Verify: `node --check`; `G-FAST`.
  - Commit: `refactor(stage1): 7.4 add branding provider`
- [ ] **7.5 [A] `printing/printWindow.js`**
  - Create: exports `printHtml(...)` containing the off-screen `BrowserWindow` creation, load, `executeJavaScript`, print options and cleanup, verbatim (same options and same call order as the baseline; electron allowed in `printing/`).
  - Verify: `node --check`; `G-FAST`.
  - Commit: `refactor(stage1): 7.5 add print window`
- [ ] **7.6 [A] `services/receipt.service.js`**
  - Create: `createReceiptService({ fsAdapter })` with `printReceipt(data)` orchestrating: asset path (7.2) -> read `bill.html` and `logo.png` -> data URI -> template (7.3) -> print window (7.5); returns the exact legacy result shape. `fs` reading is allowed in services.
  - Verify: shape check; `G-FAST`.
  - Commit: `refactor(stage1): 7.6 add receipt service`
- [ ] **7.7 [W] Wire `print:receipt`** (container registration included). Verify: `G-MAIN:10`. Commit: `refactor(stage1): 7.7 wire print receipt`
- [ ] **7.8 [R] Clean `print.ipc.js`**, add to `ipcEnforced`. Verify: `G-MAIN` (full). Commit: `refactor(stage1): 7.8 clean print ipc`
- [ ] **7.9 [V] Phase 7 exit.** Confirm `node scripts/verify/frozen-hashes.cjs` still passes (assets unchanged). `git tag phase-7-done`. Commit: none.

---

## PHASE 8: BACKUP, TELEGRAM, EXPORTS (`backup.ipc.js`, 1,357 LOC, 20 channels + `system:openExternal`)

Scenarios: `11-backup-local`, `12-telegram-queue`, `12b-auto-backup-boot`, `13-backup-data-io`, `15-rbac-reception`, `14-updater-events`. Handler map: `backup:exportFull` L538-L565, `backup:restoreFull` L566-L593, `backup:create` L594-L617, `backup:restore` L618-L652, `backup:getAutoBackupsList` L653-L686, `backup:getBackupPath` L687-L699, `backup:openBackupFolder` L700-L716, `backup:retryPendingSync` L717-L720, `backup:getBackupInfo` L721-L741, `backup:getTelegramConfig` L742-L761, `backup:saveTelegramConfig` L762-L777, `backup:sendVerificationCode` L778-L836, `backup:confirmVerificationCode` L837-L873, `backup:disconnectTelegram` L874-L895, `backup:testTelegram` L896-L954, `system:openExternal` L955-L966, `backup:exportClientsCsv` L967-L1030, `backup:exportFinancialsCsv` L1031-L1100, `backup:exportJson` L1101-L1134, `backup:importJson` L1135-L1326, `backup:factoryReset` L1327-L1357. Helpers: L1-L537 (mapped in F9).

Telegram rules to preserve: automated backup every 24h; offline backups are queued; on reconnect ONLY the single newest backup is sent (I11).

- [ ] **8.1 [V] Confirm F9 BACKUP MAP**
  - Do: re-read F9; every function in `backup.ipc.js` L1-L537 and between handlers must have a target module. Fix F9 if a function is unassigned.
  - Verify: `node scripts/verify/facts-complete.cjs --through=F11`
  - Commit: `refactor(stage1): 8.1 confirm backup map`
  - CHECKPOINT: print F9 and wait for `CONTINUE`.
- [ ] **8.2 [A] Platform adapter**
  - Create: `electron/core/platform/electronPlatform.js` exporting `createElectronPlatform()` with methods wrapping exactly the Electron calls `backup.ipc.js` makes (`showSaveDialog`, `showOpenDialog`, `showMessageBox` if used, `openExternal`, `openPath`, `getPath`, `relaunch`/`quit` if used), each forwarding all arguments unchanged and using the same window argument the baseline passes (read F9). `require('electron')` is allowed here.
  - Verify: `node --check`; `G-FAST`.
  - Commit: `refactor(stage1): 8.2 add electron platform adapter`
- [ ] **8.3 [A] `services/backup/backupPaths.js`** (backup directories, file naming helpers, auto-backup folder; verbatim). Verify: `node --check`; `G-FAST`. Commit: `refactor(stage1): 8.3 add backup paths`
- [ ] **8.4 [A] `integrations/telegram/telegramHttp.js`** (https multipart upload, JSON POST, response parsing; verbatim; takes `https` through `require('https')` at call time so the harness patch applies). Verify: `node --check`; `G-FAST`. Commit: `refactor(stage1): 8.4 add telegram http`
- [ ] **8.5 [A] `repositories/backupData.repo.js`** (SQL for CSV/JSON export, JSON import inserts, factory reset deletes, telegram settings keys; R-REPO). Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 8.5 add backupData repo`
- [ ] **8.6 [A] `services/backup/zipBackup.service.js`** (`adm-zip` create/restore, `exportFull`, `restoreFull`, `create`, `restore`; platform adapter for dialogs; owner checks via `canManageBackups`). Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 8.6 add zip backup service`
- [ ] **8.7 [A] `services/backup/telegramConfig.service.js`** (`getTelegramConfig`, `saveTelegramConfig`, `sendVerificationCode`, `confirmVerificationCode`, `disconnectTelegram`, `testTelegram`). Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 8.7 add telegram config service`
- [ ] **8.8 [A] `services/backup/telegramQueue.service.js`** (offline detection, pending queue, single-newest rule, `retryPendingSync`; logic verbatim from F10). Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 8.8 add telegram queue service`
- [ ] **8.9 [A] `services/backup/autoBackup.service.js` and `backupScheduler.js`** (24h logic, timers F11; after a Telegram dispatch the scheduler calls `events.emit(EVENTS.BACKUP_DISPATCHED)`: new, no listeners, no behavior change). Verify: shape checks; `G-FAST`. Commit: `refactor(stage1): 8.9 add auto backup and scheduler`
- [ ] **8.10 [A] `services/backup/exportCsv.service.js`** (clients and financials CSV, escaping and BOM handling verbatim). Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 8.10 add csv export service`
- [ ] **8.11 [A] `services/backup/jsonData.service.js`** (`exportJson`, `importJson` L1135-L1326 in a transaction exactly as the baseline). Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 8.11 add json data service`
- [ ] **8.12 [A] `services/backup/factoryReset.service.js`.** Verify: shape check; `G-FAST`. Commit: `refactor(stage1): 8.12 add factory reset service`

Wiring (R-WIRE, one handler per step; container registration in 8.13; Verify per step in brackets):
- [ ] **8.13 [W]** `backup:getBackupPath` [`G-MAIN:11`]. Commit: `refactor(stage1): 8.13 wire backup getBackupPath`
- [ ] **8.14 [W]** `backup:openBackupFolder` [`G-MAIN:11`]. Commit: `refactor(stage1): 8.14 wire backup openBackupFolder`
- [ ] **8.15 [W]** `backup:getBackupInfo` [`G-MAIN:11`]. Commit: `refactor(stage1): 8.15 wire backup getBackupInfo`
- [ ] **8.16 [W]** `backup:getAutoBackupsList` [`G-MAIN:11`]. Commit: `refactor(stage1): 8.16 wire backup getAutoBackupsList`
- [ ] **8.17 [W]** `backup:create` [`G-MAIN:11`, `G-MAIN:15`]. Commit: `refactor(stage1): 8.17 wire backup create`
- [ ] **8.18 [W]** `backup:restore` [`G-MAIN:11`, `G-MAIN:15`]. Commit: `refactor(stage1): 8.18 wire backup restore`
- [ ] **8.19 [W]** `backup:exportFull` [`G-MAIN:11`, `G-MAIN:15`]. Commit: `refactor(stage1): 8.19 wire backup exportFull`
- [ ] **8.20 [W]** `backup:restoreFull` [`G-MAIN:11`, `G-MAIN:15`]. Commit: `refactor(stage1): 8.20 wire backup restoreFull`
- [ ] **8.21 [W]** `backup:getTelegramConfig` [`G-MAIN:12`]. Commit: `refactor(stage1): 8.21 wire backup getTelegramConfig`
- [ ] **8.22 [W]** `backup:saveTelegramConfig` [`G-MAIN:12`]. Commit: `refactor(stage1): 8.22 wire backup saveTelegramConfig`
- [ ] **8.23 [W]** `backup:testTelegram` [`G-MAIN:12`]. Commit: `refactor(stage1): 8.23 wire backup testTelegram`
- [ ] **8.24 [W]** `backup:sendVerificationCode` [`G-MAIN:12`]. Commit: `refactor(stage1): 8.24 wire backup sendVerificationCode`
- [ ] **8.25 [W]** `backup:confirmVerificationCode` [`G-MAIN:12`]. Commit: `refactor(stage1): 8.25 wire backup confirmVerificationCode`
- [ ] **8.26 [W]** `backup:disconnectTelegram` [`G-MAIN:12`]. Commit: `refactor(stage1): 8.26 wire backup disconnectTelegram`
- [ ] **8.27 [W]** `backup:retryPendingSync` [`G-MAIN:12`]. Commit: `refactor(stage1): 8.27 wire backup retryPendingSync`
- [ ] **8.28 [W]** `system:openExternal` [`G-MAIN:13`]. Commit: `refactor(stage1): 8.28 wire system openExternal`
- [ ] **8.29 [W]** `backup:exportClientsCsv` [`G-MAIN:13`, `G-MAIN:15`]. Commit: `refactor(stage1): 8.29 wire backup exportClientsCsv`
- [ ] **8.30 [W]** `backup:exportFinancialsCsv` [`G-MAIN:13`, `G-MAIN:15`]. Commit: `refactor(stage1): 8.30 wire backup exportFinancialsCsv`
- [ ] **8.31 [W]** `backup:exportJson` [`G-MAIN:13`, `G-MAIN:15`]. Commit: `refactor(stage1): 8.31 wire backup exportJson`
- [ ] **8.32 [W]** `backup:importJson` [`G-MAIN:13`, `G-MAIN:15`]. Commit: `refactor(stage1): 8.32 wire backup importJson`
- [ ] **8.33 [W]** `backup:factoryReset` [`G-MAIN:13`, `G-MAIN:15`]. Commit: `refactor(stage1): 8.33 wire backup factoryReset`
- [ ] **8.34 [W] Scheduler and boot-time hooks**
  - Modify: `backup.ipc.js` (and `main.js` only if F11 shows a timer there): replace the module-level timer/auto-backup start by `backupScheduler.start(...)` at the SAME position and with the same intervals and initial delays.
  - Verify: `G-MAIN:12` (includes `12b-auto-backup-boot`), `G-MAIN:11`.
  - Commit: `refactor(stage1): 8.34 scheduler wiring`
- [ ] **8.35 [R] Clean `backup.ipc.js`** (R-CLEAN; delete every moved helper), add to `ipcEnforced`. Target under 120 lines. Verify: `G-MAIN` (full). Commit: `refactor(stage1): 8.35 clean backup ipc`
- [ ] **8.36 [H] Human smoke after Phase 8** (Appendix B1, B2, B5, B6). Then `git tag phase-8-done`.

---

## PHASE 9: BACKEND CLOSEOUT

- [ ] **9.1 [W] Final container.** Review `container.js`: it must create every repository and service registered in Phases 2 to 8 in dependency order and expose them as `repos.*` and `services.*` (plus `platform`). No logic. Verify: `G-MAIN`. Commit: `refactor(stage1): 9.1 finalize container`
- [ ] **9.2 [W] `app:launched` event.** Modify `electron/main.js` only: after the window is created (F3), add `require('./core/events').emit('app:launched');`. No listeners exist in Stage 1. Verify: `G-MAIN`. Commit: `refactor(stage1): 9.2 emit app launched event`
- [ ] **9.3 [V] Backend size audit.** Run `node scripts/refactor/loc.cjs`. Targets: every `ipc/*.ipc.js` under 120 lines, `main.js` under 80, `db.js` under 120, `schema.js` under 120. Report exceptions with reasons; do not refactor further without asking. Commit: none.
- [ ] **9.4 [V] Strict layers.** `backendExempt` must be empty and `ipcEnforced` must list all 14 ipc files. Set it so, then run `node scripts/verify/layers.cjs --strict`. Fix only violations in files created by this plan. Verify: `OK layers (strict)`. Commit: `refactor(stage1): 9.4 strict layers backend`
- [ ] **9.5 [V] Backend exit gate.** Verify: `G-MAIN` (full), `node scripts/verify/diff-ipc.cjs --self` identical. `git tag backend-done`. Commit: none.
- [ ] **9.6 [H] Human smoke of the whole backend** (Appendix B, all sections). Wait for `CONTINUE`.

---
## PHASE 10: RENDERER FOUNDATIONS (React 19, ESM)

Frontend verification is differential: the baseline page (`.baseline/src/...`) and the current page are rendered with the same fake `window.electronAPI`, the same user, a frozen date, and identical interactions; normalized HTML after every interaction, the ordered list of API calls (with arguments) and `sessionStorage` content must be identical (4.11). `G-UI` runs all of it plus `npx vite build`.

- [ ] **10.1 [V] FACTS F12 to F15 (frontend ground truth)**
  - Read: `.baseline/src/App.jsx` (125), `context/AuthContext.jsx` (50), `components/layout/Sidebar.jsx` (82), `AppShell.jsx` (43), `main.jsx`, and every outline in `docs/refactor/outlines/src__*.txt`.
  - Do: fill **F12** (AuthContext: exported names such as `AuthProvider` and `useAuth`, the `sessionStorage` key holding the user, the exact normalization code; plus EVERY `sessionStorage` and `localStorage` key in the codebase with file and purpose, including `dashboardScrollY` and the cached Clients filter-tab key). **F13** (per page, for Dashboard, Clients, ClientProfile, Settings, Reports, Login, SetupWizard, TopNav, HistoricalArchive: every inner function component with line range; the state groups; the effects; the JSX regions with natural boundaries and a proposed component name each; which regions are role-gated). **F14** (all 98 `window.electronAPI` call sites: file, line, exact call form including optional chaining and destructuring such as `const api = window.electronAPI`). **F15** (how the reception shield is implemented per page: which JSX elements, which lines, the real widget titles). Facts only.
  - Verify: `node scripts/verify/facts-complete.cjs --through=F15`
  - Commit: `refactor(stage1): 10.1 FACTS F12-F15`

- [ ] **10.2 [A] Test tooling (the ONLY allowed `npm install`)**
  - Do: run exactly `npm install --save-dev vitest jsdom @testing-library/react @testing-library/dom`. If it fails with a peer-dependency error, retry ONCE with `--legacy-peer-deps`. If it still fails, STOP and report the full error (do not try other packages or versions).
  - Create: `vitest.config.js`, `src/__tests__/setup.js` (4.11).
  - Modify: `package.json`: add the script `"test:ui": "vitest run"`, nothing else besides what npm wrote. Then run `node scripts/verify/frozen-hashes.cjs --write --only=package.json`.
  - Verify: `npx vitest run --passWithNoTests` exits 0; `G-FAST`.
  - Commit: `refactor(stage1): 10.2 add vitest tooling`

- [ ] **10.3 [A] Diff kit, fixtures, smoke tests**
  - Create: `src/__tests__/helpers/diffKit.jsx` (4.11); `src/__tests__/helpers/fixtures.js` exporting `fixtures.sessionFor(role)` (the session entry F12 describes for user id 1 as owner and id 2 as reception) and `fixtures.apiResults` (an object mapping API paths such as `'clients.getAll'` to realistic return values whose SHAPES come from F6 and the baseline handlers: 3 active, 2 expiring, 2 expired, 2 frozen clients, 1 with debt, 1 birthday today, 2 packages, payments today); `src/__tests__/diff/smoke.diff.test.jsx` rendering Login, SetupWizard, Dashboard, Clients, ClientProfile (route with a client id), Settings and Reports as owner and as reception (baseline vs current, initial snapshot only).
  - Verify: `G-UI:smoke`. It must pass because both trees are identical now. If a test is flaky (two runs differ), fix the normalizer or fixtures, never loosen the comparison.
  - Commit: `refactor(stage1): 10.3 add diff kit and smoke tests`

- [ ] **10.4 [A] `src/domain/roles.js` and parity test**
  - Create: `src/domain/roles.js`: `export const PRIMARY_OWNER_ID = 1; export function isOwner(user) { return user?.role?.toLowerCase() === 'owner'; } export function normalizeRole(user) { ... }` where `normalizeRole` reproduces EXACTLY the normalization code F12 records from `AuthContext.jsx`.
  - Create: `src/__tests__/unit/rolesParity.test.js` asserting, for ids 1, 2, 3 and roles `admin|owner|reception|coach|undefined`, that `normalizeRole(...).role` equals `electron/domain/roles.js` `normalizeRole(...).role` (load the CommonJS file with `createRequire(import.meta.url)`), and that `isOwner` matches the universal check.
  - Verify: `G-UI:rolesParity`.
  - Commit: `refactor(stage1): 10.4 add frontend roles domain`

### API facade (the only place `window.electronAPI` may appear after Phase 15)
Template (one file per namespace; evaluated at call time so test fakes work; keep optional chaining only where F14 shows it at the original call site):

```js
// src/services/api/clientsApi.js
export const clientsApi = {
  getAll: (...args) => window.electronAPI.clients.getAll(...args),
  getById: (...args) => window.electronAPI.clients.getById(...args),
};
```

- [ ] **10.5 [A] Facade part 1:** `authApi.js`, `clientsApi.js`, `packagesApi.js`, `subscriptionsApi.js`, `checkinApi.js`. Method lists come from F7 and F14 (every method the renderer uses, plus every other method preload exposes in that namespace). Verify: `G-FAST`. Commit: `refactor(stage1): 10.5 api facade part 1`
- [ ] **10.6 [A] Facade part 2:** `paymentsApi.js`, `bodyProgressApi.js`, `expensesApi.js`, `alertsApi.js`, `notificationsApi.js`, `reportsApi.js`. Verify: `G-FAST`. Commit: `refactor(stage1): 10.6 api facade part 2`
- [ ] **10.7 [A] Facade part 3:** `backupApi.js`, `printApi.js`, `updaterApi.js` (including the `on...` event subscriptions exactly as used at `TopNav.jsx` L24-L40 and `UpdateNotification.jsx` L10-L49), `settingsApi.js`, `systemApi.js` (`openExternal`, top-level `openExternalUrl`, `getPathForFile`, top-level `settleDebt`), and `src/services/api/index.js` re-exporting all. Verify: `G-FAST`. Commit: `refactor(stage1): 10.7 api facade part 3`
- [ ] **10.8 [A] Facade verification scripts**
  - Create: `scripts/verify/api-facade.cjs`:
    ```js
    'use strict';
    const path = require('path'); const fs = require('fs'); const os = require('os'); const { pathToFileURL } = require('url');
    const dir = path.resolve(__dirname, '..', '..', 'src', 'services', 'api');
    const calls = [];
    function rec(parts) { return new Proxy(function () {}, { get: (t, p) => (typeof p === 'symbol' ? undefined : rec(parts.concat(String(p)))), apply: (t, th, args) => { calls.push({ path: parts.join('.'), args }); return 'ok'; } }); }
    globalThis.window = { electronAPI: rec([]) };
    (async () => {
      let n = 0;
      for (const f of fs.readdirSync(dir).filter((x) => /Api\.js$/.test(x))) {
        const mod = await import(pathToFileURL(path.join(dir, f)).href);
        for (const [name, api] of Object.entries(mod)) {
          for (const [m, fn] of Object.entries(api)) {
            if (typeof fn !== 'function') continue;
            const before = calls.length; fn(1, 'x');
            if (calls.length !== before + 1 || JSON.stringify(calls[before].args) !== '[1,"x"]') { console.error('FACADE MISMATCH ' + name + '.' + m); process.exit(1); }
            n += 1;
          }
        }
      }
      fs.writeFileSync(path.join(os.tmpdir(), 'gympro-facade-paths.json'), JSON.stringify(calls.map((c) => c.path).sort()));
      console.log('OK api-facade ' + n + ' methods');
    })();
    ```
    and `scripts/verify/facade-coverage.cjs`: reads `%TEMP%/gympro-facade-paths.json`, scans every file under `.baseline/src` for the regex `window\.electronAPI\.([A-Za-z0-9_.?]+)`, strips `?` characters, and fails if a found path is neither equal to a facade path nor a prefix of one (`facadePath.startsWith(found + '.')`); prints `OK facade-coverage <N> paths`.
  - Verify: `node scripts/verify/api-facade.cjs` then `node scripts/verify/facade-coverage.cjs`.
  - Commit: `refactor(stage1): 10.8 add facade verification`

- [ ] **10.9 [A] Route and guard tests (baseline first)**
  - Create: `src/__tests__/diff/routes.diff.test.jsx`: renders `App` (baseline and current) for owner and reception on routes `/`, `/clients`, `/reports`, `/settings`, and with no user (login screen); with `checkOwnerExists` returning both true and false. If `App.jsx` creates its own router, set the location with `window.history.pushState` / `location.hash` before render (F13 says which router). Compares HTML snapshots and API calls (I5: reception cannot reach `Reports`).
  - Verify: `G-UI:routes`.
  - Commit: `refactor(stage1): 10.9 add route tests`
- [ ] **10.10 [M] Move `ProtectedRoute` and `OwnerRoute`** from `App.jsx` into `src/app/guards/ProtectedRoute.jsx` and `OwnerRoute.jsx` (R-UI-MOVE). Verify: `G-UI:routes`, `G-UI:smoke`. Commit: `refactor(stage1): 10.10 move route guards`
- [ ] **10.11 [M] Move the owner-exists check** (`App.jsx` L52 effect and its states) into `src/app/SetupGate.jsx` as a component that renders `children` exactly where the original rendered them; if moving it changes the order of hooks or any rendered DOM, STOP and report. Verify: `G-UI:routes`. Commit: `refactor(stage1): 10.11 move setup gate`
- [ ] **10.12 [A+W] `AppGate.jsx` pass-through.** Create `src/app/AppGate.jsx`: `export default function AppGate({ children }) { return <>{children}</>; }` (Stage 2 seam). Modify `App.jsx` to wrap the routes in `<AppGate>`. Verify: `G-UI:routes`. Commit: `refactor(stage1): 10.12 add AppGate`
- [ ] **10.13 [W] `AuthContext` uses `domain/roles.js`** (import `normalizeRole`, same behavior). Verify: `G-UI:rolesParity`, `G-UI:routes`. Commit: `refactor(stage1): 10.13 AuthContext uses roles domain`
- [ ] **10.14 [W] `App.jsx` API calls through the facade** (`checkOwnerExists` at L52 or in `SetupGate`, `backup.retryPendingSync` at L94; R-UI-API). Verify: `G-UI:routes`. Commit: `refactor(stage1): 10.14 App uses api facade`
- [ ] **10.15 [A] Enable the frontend layer rule**
  - Modify: `docs/refactor/layers-enforced.json`: set `frontendEnforce` to `true` and `frontendExempt` to exactly: `src/pages/Dashboard.jsx`, `src/pages/Clients.jsx`, `src/pages/ClientProfile.jsx`, `src/pages/Settings.jsx`, `src/pages/Login.jsx`, `src/pages/SetupWizard.jsx`, `src/pages/Reports.jsx`, `src/components/HistoricalArchive.jsx`, `src/components/layout/TopNav.jsx`, `src/components/UpdateNotification.jsx`, `src/components/CheckInModal.jsx`, `src/components/modals/SettleDebtModal.jsx`, `src/utils/whatsapp.js`. (Files in `src/features/**` created later never need an exemption.)
  - Verify: `node scripts/verify/layers.cjs` prints `OK layers`; `G-FAST`.
  - Commit: `refactor(stage1): 10.15 enable frontend layer rule`

Shared components (each step: R-UI-API, remove the file from `frontendExempt`, Verify `G-UI`):
- [ ] **10.16 [A] Shared component tests.** Create `src/__tests__/diff/shared.diff.test.jsx`: `CheckInModal` (render with props, fill, submit; compare API calls), `SettleDebtModal` (same), `UpdateNotification` (simulate the update events through the fake API's `on...` callbacks captured from `api.__calls`), `utils/whatsapp.js` (call its exported functions with fixtures). Verify: `G-UI:shared`. Commit: `refactor(stage1): 10.16 add shared component tests`
- [ ] **10.17 [W] `CheckInModal.jsx`** (L17 `subscriptions.checkIn`). Commit: `refactor(stage1): 10.17 CheckInModal uses facade`
- [ ] **10.18 [W] `SettleDebtModal.jsx`** (L26 top-level `settleDebt`). Commit: `refactor(stage1): 10.18 SettleDebtModal uses facade`
- [ ] **10.19 [W] `UpdateNotification.jsx`** (L10 to L49). Commit: `refactor(stage1): 10.19 UpdateNotification uses facade`
- [ ] **10.20 [W] `TopNav.jsx`** (L24 to L40 updater calls only; the file is split in Phase 15). Commit: `refactor(stage1): 10.20 TopNav uses facade`
- [ ] **10.21 [W] `utils/whatsapp.js`** (L88 `openExternalUrl`, L230 `settings.getWhatsAppTemplates`). Commit: `refactor(stage1): 10.21 whatsapp util uses facade`
- [ ] **10.22 [W] `components/HistoricalArchive.jsx`** (L24, L48, L60 `reports.getHistoricalMonthlyData`). Add a diff test case for it in `shared.diff.test.jsx` first (same step). Commit: `refactor(stage1): 10.22 HistoricalArchive uses facade`
- [ ] **10.23 [V] Phase 10 exit.** Verify: `G-UI` (full) and `node scripts/verify/api-facade.cjs`. `git tag phase-10-done`. Commit: none.

---

## FRONTEND PAGE RECIPE (used by Phases 11 to 15)

For each God page the steps always follow this order. Names in `{...}` are filled from F13 (regions, line ranges) of that page.

1. `[V]` Page map: re-read the page's F13 entry and the page's outline; list the regions to extract and their target names.
2. `[A]` Differential test for the page (`src/__tests__/diff/<page>.diff.test.jsx`, as in 4.11). It covers owner and reception, every interaction the page supports (tabs, filters, modals, submit, delete, navigation), and asserts HTML snapshots, API call lists and `sessionStorage`. It must pass on the untouched page (baseline vs current identical).
3. `[W]` Route the page's `window.electronAPI` calls through the facade (R-UI-API) and remove the page from `frontendExempt`.
4. `[M]` Pure helpers to `utils/` (R-UI-UTIL), then state/effects groups to hooks (R-UI-HOOK), one per step.
5. `[M]`/`[W]` One component per step (R-UI-MOVE if it already exists as a function, else R-UI-JSX), leaf-first: smallest and deepest regions first, containers last.
6. `[W]` Final shell: create `src/features/<feature>/<Name>Page.jsx` containing the current page content, then replace `src/pages/<Name>.jsx` with the one-line shim `export { default } from '../features/<feature>/<Name>Page.jsx';` (R-UI-SHELL target: under 150 lines).
7. `[V]` Exit gate: `G-UI` (full), then `[H]` smoke for that page.

Every `[M]`/`[W]` step in a page phase verifies with `G-UI:<page>` (the page's diff test) and every phase exit with the full `G-UI`. A moved component keeps its `className` strings, text, and element order byte for byte; a moved hook keeps hook order and dependency arrays byte for byte.

---
## PHASE 11: DASHBOARD (`Dashboard.jsx`, 745 LOC -> shell under 150)

Known API call sites (baseline): `reports.getDashboardMetrics` L67, `alerts.getCounts` L68, `alerts.getExpiringSoon` L69, `payments.getAll` L70 (skipped for reception), `packages.getAll` L71, `clients.*` L72, `clients.getTodayBirthdays` L73, `subscriptions.renew` L308. Page content (audit): quick check-in modal, active metrics, expiring and expired alert tables, revenue widgets, birthdays; `sessionStorage` key `dashboardScrollY`.

- [ ] **11.1 [V] Dashboard map.** Write the Dashboard region list (names, line ranges, gating) into F13 if incomplete. Verify: `node scripts/verify/facts-complete.cjs --through=F15`. Commit: `refactor(stage1): 11.1 dashboard map`
- [ ] **11.2 [A] Dashboard diff test.** Create `src/__tests__/diff/dashboard.diff.test.jsx` (example in 4.11). Cases: owner and reception initial render; reception must NOT call `payments.getAll` (compare call lists); the reception `DEBTS` card shows no `EGP` total and the expiring table has `col-span-full`; owner opens the quick check-in modal and submits; owner clicks renew on an expiring row (L308 path); scroll restoration: set `sessionStorage.dashboardScrollY`, spy `window.scrollTo`, render, then unmount after defining `window.scrollY` and compare the stored value. Verify: `G-UI:dashboard`. Commit: `refactor(stage1): 11.2 dashboard diff test`
- [ ] **11.3 [W] Dashboard API calls through the facade** (L67-L73, L308), remove from `frontendExempt`. Verify: `G-UI:dashboard`. Commit: `refactor(stage1): 11.3 dashboard uses facade`
- [ ] **11.4 [M] `features/dashboard/utils/dashboardMetrics.js`** (all pure KPI and sum calculations). Commit: `refactor(stage1): 11.4 dashboard metrics util`
- [ ] **11.5 [M] `features/dashboard/hooks/useDashboardData.js`** (the load effect with its states; the payments fetch stays conditional on `isOwner`). Commit: `refactor(stage1): 11.5 useDashboardData`
- [ ] **11.6 [M] `hooks/useScrollRestoration.js`** (the scroll save/restore effect using `dashboardScrollY`, key string unchanged). Commit: `refactor(stage1): 11.6 useScrollRestoration`
- [ ] **11.7 [M] Component `QuickCheckIn`** (modal region). Commit: `refactor(stage1): 11.7 dashboard QuickCheckIn`
- [ ] **11.8 [M] Component `MetricCards`** (KPI card row; receives `isOwner` and the values as props; the hidden cards for reception stay hidden by the same conditions). Commit: `refactor(stage1): 11.8 dashboard MetricCards`
- [ ] **11.9 [M] Component `ExpiringTable`** (keeps the `col-span-full` class logic for reception). Commit: `refactor(stage1): 11.9 dashboard ExpiringTable`
- [ ] **11.10 [M] Component `ExpiredTable`.** Commit: `refactor(stage1): 11.10 dashboard ExpiredTable`
- [ ] **11.11 [M] Component `RevenueWidget`** (owner only region). Commit: `refactor(stage1): 11.11 dashboard RevenueWidget`
- [ ] **11.12 [M] Component `BirthdaysCard`** (if the region exists per F13; otherwise record "no birthdays region" and skip). Commit: `refactor(stage1): 11.12 dashboard BirthdaysCard`
- [ ] **11.13 [W] Shell and shim:** `features/dashboard/DashboardPage.jsx` + `pages/Dashboard.jsx` shim. Commit: `refactor(stage1): 11.13 dashboard shell`
- [ ] **11.14 [V] Exit.** Verify: `G-UI` (full). `git tag phase-11-done`. Then **[H]** smoke (Appendix B1, B2, B3 owner and reception). Commit: none.
  - Verify for steps 11.4 to 11.13: `G-UI:dashboard`.

---

## PHASE 12: CLIENTS PAGE (`Clients.jsx`, 1,299 LOC -> shell under 150)

Known API call sites: `clients.getStats` L334, `packages.getAll` L383, `clients.update` L550, `clients.create` L575, `subscriptions.create` L602, `print.receipt` L623, `clients.delete` L678. Page content: 6 KPI filter tabs (`ACTIVE` hidden for reception; a cached `active` tab resets to `all`), debounced search, client table, debt sums (EGP hidden for reception), add/edit/delete modals.

- [ ] **12.1 [V] Clients map** (regions, tab storage key, debounce delay in ms, form state) into F13. Verify: `node scripts/verify/facts-complete.cjs --through=F15`. Commit: `refactor(stage1): 12.1 clients map`
- [ ] **12.2 [A] Clients diff test** (`clients.diff.test.jsx`): owner and reception initial; every tab click; search typing then `await wait(500)`; reception with the cached `active` tab in `sessionStorage` (must show `all`; compare stored value after); `DEBTS` card text for reception (no `EGP`); open add modal, fill, submit (create client then create subscription then print receipt call list); edit; delete as owner (confirm dialog), delete control absent for reception. Verify: `G-UI:clients`. Commit: `refactor(stage1): 12.2 clients diff test`
- [ ] **12.3 [W] Clients API calls through the facade**, remove from `frontendExempt`. Commit: `refactor(stage1): 12.3 clients uses facade`
- [ ] **12.4 [M] `features/clients/utils/clientFilters.js`** (filter predicates, KPI counts, debt sums). Commit: `refactor(stage1): 12.4 clientFilters util`
- [ ] **12.5 [M] `hooks/useDebouncedValue.js`** (only if the page implements the debounce inline with `useEffect` + `setTimeout`; move verbatim, same delay). Commit: `refactor(stage1): 12.5 useDebouncedValue`
- [ ] **12.6 [M] `features/clients/hooks/useClientsList.js`** (fetch and list state). Commit: `refactor(stage1): 12.6 useClientsList`
- [ ] **12.7 [M] `features/clients/hooks/useClientFilters.js`** (active tab state, its `sessionStorage` persistence and the reception reset to `all`, search state). Commit: `refactor(stage1): 12.7 useClientFilters`
- [ ] **12.8 [M] Component `KpiFilterTabs`** (the `ACTIVE` tab hidden for reception by the same condition). Commit: `refactor(stage1): 12.8 KpiFilterTabs`
- [ ] **12.9 [M] Component `ClientsTable`** (rows and cells; row-level actions received as props). Commit: `refactor(stage1): 12.9 ClientsTable`
- [ ] **12.10 [M] Component `AddClientModal`** (form state stays inside only if it is already local to that modal region; otherwise passed as props). Commit: `refactor(stage1): 12.10 AddClientModal`
- [ ] **12.11 [M] Component `EditClientModal`.** Commit: `refactor(stage1): 12.11 EditClientModal`
- [ ] **12.12 [M] Component `DeleteClientDialog`** (owner only). Commit: `refactor(stage1): 12.12 DeleteClientDialog`
- [ ] **12.13 [M] Any remaining modal region found in F13** (renew, receipt choice), one component per step, numbered 12.13a, 12.13b. Commit: `refactor(stage1): 12.13 remaining clients modals`
- [ ] **12.14 [W] Shell and shim:** `features/clients/ClientsPage.jsx` + `pages/Clients.jsx` shim. Commit: `refactor(stage1): 12.14 clients shell`
- [ ] **12.15 [V] Exit.** `G-UI` (full); `git tag phase-12-done`; then **[H]** smoke (Appendix B3, B4). Commit: none.
  - Verify for steps 12.4 to 12.14: `G-UI:clients`.

---

## PHASE 13: CLIENT PROFILE (`ClientProfile.jsx`, 1,775 LOC -> shell under 150)

Known API call sites: `clients.update` L110, `subscriptions.renew` L297, `subscriptions.create` L298, `print.receipt` L305 and L929, `subscriptions.update` L527, `clients.getById` L746, `packages.getAll` L762, `clients.delete` L775, `subscriptions.delete` L803 (hidden for reception), `getPathForFile` L842-L843, `clients.uploadPhoto` L847, `clients.deletePhoto` L880, `subscriptions.freeze` L901, `subscriptions.unfreeze` L916, `bodyProgress.delete` L1444. Content (audit): client profile, subscription history, payments, renewals, freezes, debt settlement, photo upload, body progress, contextual back navigation (returns to the exact previous route with filters and scroll).

- [ ] **13.1 [V] ClientProfile map** into F13: every inner component, every modal, form state groups, the back-navigation logic. **CHECKPOINT:** print the map and wait for `CONTINUE`. Commit: `refactor(stage1): 13.1 clientprofile map`
- [ ] **13.2 [A] ClientProfile diff test** (`clientProfile.diff.test.jsx`): owner and reception; delete subscription and delete client controls absent for reception (I5); edit profile submit; renew; create subscription; freeze (timed and indefinite) and unfreeze; edit subscription; delete subscription (owner, confirm); delete client (owner); photo upload (stub `getPathForFile` and `File`) and delete photo; settle debt modal; body progress list and delete; print receipt from both L305 and L929 paths; back button: render with router state from Dashboard and from Clients and assert the navigation target equals baseline (I6). Verify: `G-UI:clientProfile`. Commit: `refactor(stage1): 13.2 clientprofile diff test`
- [ ] **13.3 [W] ClientProfile API calls through the facade**, remove from `frontendExempt`. Commit: `refactor(stage1): 13.3 clientprofile uses facade`
- [ ] **13.4 [M] `features/client-profile/utils/`** (date, status, and money display helpers that are pure). Commit: `refactor(stage1): 13.4 clientprofile utils`
- [ ] **13.5 [M] Hook `useClientProfile`, part 1** (client load: `getById`, packages, loading and error state). Commit: `refactor(stage1): 13.5 useClientProfile load`
- [ ] **13.6 [M] Hook `useClientProfile`, part 2** (derived values and back-navigation handler). Commit: `refactor(stage1): 13.6 useClientProfile derived`
- [ ] **13.7 [M] Component `ProfileHeader`.** Commit: `refactor(stage1): 13.7 ProfileHeader`
- [ ] **13.8 [M] Component `PhotoPanel`** (upload and delete; keeps `getPathForFile` usage). Commit: `refactor(stage1): 13.8 PhotoPanel`
- [ ] **13.9 [M] Component `ProfileInfoForm`** (edit client; L110 update). Commit: `refactor(stage1): 13.9 ProfileInfoForm`
- [ ] **13.10 [M] Component `SubscriptionHistory`** (list; the delete button gated by `isOwner`). Commit: `refactor(stage1): 13.10 SubscriptionHistory`
- [ ] **13.11 [M] Component `RenewModal`** (renew and create; L297-L298). Commit: `refactor(stage1): 13.11 RenewModal`
- [ ] **13.12 [M] Component `FreezeModal`** (L901). Commit: `refactor(stage1): 13.12 FreezeModal`
- [ ] **13.13 [M] Component `UnfreezeConfirm`** (L916). Commit: `refactor(stage1): 13.13 UnfreezeConfirm`
- [ ] **13.14 [M] Component `EditSubscriptionModal`** (L527). Commit: `refactor(stage1): 13.14 EditSubscriptionModal`
- [ ] **13.15 [M] Component `DeleteConfirmDialogs`** (subscription and client deletion; owner only). Commit: `refactor(stage1): 13.15 delete dialogs`
- [ ] **13.16 [M] Component `PaymentsPanel`** (payments table and receipt print buttons L305, L929). Commit: `refactor(stage1): 13.16 PaymentsPanel`
- [ ] **13.17 [M] Component `BodyProgressPanel`** (list, add, delete L1444). Commit: `refactor(stage1): 13.17 BodyProgressPanel`
- [ ] **13.18 [M] Any remaining inner function component found in F13**, one per step (13.18a, 13.18b ...). Commit: `refactor(stage1): 13.18 remaining clientprofile parts`
- [ ] **13.19 [W] Shell and shim:** `features/client-profile/ClientProfilePage.jsx` + `pages/ClientProfile.jsx` shim. Commit: `refactor(stage1): 13.19 clientprofile shell`
- [ ] **13.20 [V] Exit.** `G-UI` (full); `git tag phase-13-done`; **[H]** smoke (Appendix B3, B4, B5). Commit: none.
  - Verify for steps 13.4 to 13.19: `G-UI:clientProfile`.

---

## PHASE 14: SETTINGS (`Settings.jsx`, 1,946 LOC -> tab shell under 100). Leaf-first, one tab at a time

Known API call sites: `auth.getUsers` L112, `settings.getWhatsAppTemplates` L127, `settings.saveWhatsAppTemplates` L141, `packages.toggleActive` L153, `packages.update` L253, `packages.create` L255, `backup.getAutoBackupsList` L269, `backup.getBackupPath` L278, `backup.openBackupFolder` L292, `backup.getTelegramConfig` L304, `system.openExternal` L330, `backup.sendVerificationCode` L348, `backup.confirmVerificationCode` L371, `backup.disconnectTelegram` L398, `backup.saveTelegramConfig` L424, `backup.testTelegram` L443, `backup.exportClientsCsv` L513, `backup.exportFinancialsCsv` L525, `backup.exportJson` L537, `backup.importJson` L550, `backup.factoryReset` L572, `auth.createAdmin` L598, `auth.deleteUser` L616. Tabs: WhatsApp templates, backups, Telegram sync, package (plan) management, staff management, system info.

- [ ] **14.1 [V] Settings map** into F13: every inner component, the tab switch state, the system-info region. **CHECKPOINT:** print and wait for `CONTINUE`. Commit: `refactor(stage1): 14.1 settings map`
- [ ] **14.2 [A] Settings diff test** (`settings.diff.test.jsx`): owner renders every tab (click through all, snapshot each); Staff table: only `id === 1` shows `Protected`, others show action buttons (I5); add staff modal submit; delete staff; packages create/update/toggle; WhatsApp template save; backup tab: list, open folder, Telegram flow (send code, confirm, test, save, disconnect), CSV/JSON export, import, factory reset confirm. Also assert reception cannot reach Settings (route test already covers; add a direct render case). Verify: `G-UI:settings`. Commit: `refactor(stage1): 14.2 settings diff test`
- [ ] **14.3 [W] Settings API calls through the facade**, remove from `frontendExempt`. Commit: `refactor(stage1): 14.3 settings uses facade`

Staff tab:
- [ ] **14.4 [M] `settings/staff/useStaff.js`** (L112, L598, L616 state and handlers). Commit: `refactor(stage1): 14.4 useStaff`
- [ ] **14.5 [M] `StaffTable.jsx`** (rows; `Protected` only for `id === 1`). Commit: `refactor(stage1): 14.5 StaffTable`
- [ ] **14.6 [M] `AddStaffModal.jsx`.** Commit: `refactor(stage1): 14.6 AddStaffModal`
- [ ] **14.7 [M] `StaffTab.jsx`** composing the three. Commit: `refactor(stage1): 14.7 StaffTab`

Packages tab:
- [ ] **14.8 [M] `settings/packages/usePackages.js`** (L153, L253, L255). Commit: `refactor(stage1): 14.8 usePackages`
- [ ] **14.9 [M] `PackageFormModal.jsx`.** Commit: `refactor(stage1): 14.9 PackageFormModal`
- [ ] **14.10 [M] `PackagesTab.jsx`.** Commit: `refactor(stage1): 14.10 PackagesTab`

WhatsApp tab:
- [ ] **14.11 [M] `settings/whatsapp/useTemplates.js`** (L127, L141). Commit: `refactor(stage1): 14.11 useTemplates`
- [ ] **14.12 [M] `WhatsAppTab.jsx`.** Commit: `refactor(stage1): 14.12 WhatsAppTab`

Backup tab:
- [ ] **14.13 [M] `settings/backup/useBackup.js`** (L269, L278, L292, L513-L572 handlers). Commit: `refactor(stage1): 14.13 useBackup`
- [ ] **14.14 [M] `LocalBackups.jsx`.** Commit: `refactor(stage1): 14.14 LocalBackups`
- [ ] **14.15 [M] `useTelegram.js`** (L304-L443 state machine). Commit: `refactor(stage1): 14.15 useTelegram`
- [ ] **14.16 [M] `TelegramPanel.jsx`** (keeps `system.openExternal` L330). Commit: `refactor(stage1): 14.16 TelegramPanel`
- [ ] **14.17 [M] `DataExport.jsx`** (L513, L525, L537). Commit: `refactor(stage1): 14.17 DataExport`
- [ ] **14.18 [M] `DangerZone.jsx`** (import L550, factory reset L572 with its confirmations). Commit: `refactor(stage1): 14.18 DangerZone`
- [ ] **14.19 [M] `BackupTab.jsx`** composing them. Commit: `refactor(stage1): 14.19 BackupTab`
- [ ] **14.20 [M] System info region** (component `SystemInfoTab` if F13 lists one). Commit: `refactor(stage1): 14.20 SystemInfoTab`
- [ ] **14.21 [W] Shell and shim:** `features/settings/SettingsPage.jsx` (tab state and tab bar only) + `pages/Settings.jsx` shim. Commit: `refactor(stage1): 14.21 settings shell`
- [ ] **14.22 [V] Exit.** `G-UI` (full); `git tag phase-14-done`; **[H]** smoke (Appendix B6, B7). Commit: none.
  - Verify for steps 14.4 to 14.21: `G-UI:settings`.

---

## PHASE 15: REMAINING FRONTEND FILES

Reports (505), Login (312), SetupWizard (201), TopNav (322), HistoricalArchive (278), Sidebar (82), AppShell (43), `utils/*`.

- [ ] **15.1 [A] Reports diff test** (`reports.diff.test.jsx`: owner only; all 4 report calls, expenses create and delete L70 and L96, month switch, HistoricalArchive open). Verify: `G-UI:reports`. Commit: `refactor(stage1): 15.1 reports diff test`
- [ ] **15.2 [W] Reports API calls through the facade** (L41-L45, L70, L96, payments L42, expenses L43), remove from `frontendExempt`. Commit: `refactor(stage1): 15.2 reports uses facade`
- [ ] **15.3 [M] `features/reports/hooks/useReports.js`** (load effect and states). Commit: `refactor(stage1): 15.3 useReports`
- [ ] **15.4 [M] Components** `ExpensesPanel`, `RevenueChart`, `DistributionChart`, `SummaryCards` (one per step 15.4a to 15.4d, names finalized from F13). Commit: `refactor(stage1): 15.4 reports components`
- [ ] **15.5 [M] Move `components/HistoricalArchive.jsx` to `features/reports/components/HistoricalArchive.jsx`;** leave `components/HistoricalArchive.jsx` as a one-line re-export if anything else imports it. Commit: `refactor(stage1): 15.5 move HistoricalArchive`
- [ ] **15.6 [W] Reports shell and shim** (`features/reports/ReportsPage.jsx`). Verify for 15.3 to 15.6: `G-UI:reports`. Commit: `refactor(stage1): 15.6 reports shell`
- [ ] **15.7 [A] Login and SetupWizard diff tests** (`auth.diff.test.jsx`: login ok, wrong password, forgot-password PIN flow L66 and L90, setup owner L45 then auto-login L58). Verify: `G-UI:auth`. Commit: `refactor(stage1): 15.7 auth diff tests`
- [ ] **15.8 [W] Login API calls through the facade** (L45, L66, L90, L102). Commit: `refactor(stage1): 15.8 login uses facade`
- [ ] **15.9 [W] SetupWizard API calls through the facade** (L45, L58). Commit: `refactor(stage1): 15.9 setupwizard uses facade`
- [ ] **15.10 [M] Login: extract components found in F13** (for example `ForgotPasswordPanel`), one per step. Commit: `refactor(stage1): 15.10 login components`
- [ ] **15.11 [W] Login and SetupWizard shells and shims** (`features/auth/LoginPage.jsx`, `SetupWizardPage.jsx`). Verify for 15.8 to 15.11: `G-UI:auth`. Commit: `refactor(stage1): 15.11 auth shells`
- [ ] **15.12 [M] `TopNav.jsx`: extract `NotificationsDropdown` and the update-badge region** (R-UI-MOVE/JSX), file under 200 lines afterwards. Verify: `G-UI` (TopNav is rendered by smoke and route tests; add a `topnav.diff.test.jsx` case with notification fixtures first, same step). Commit: `refactor(stage1): 15.12 split TopNav`
- [ ] **15.13 [V] Sidebar and AppShell tests.** Add cases to `routes.diff.test.jsx`: `Sidebar` shows `Reports` and `Settings` only when `user.role === 'owner'` (I5). No code change unless a test fails. Verify: `G-UI:routes`. Commit: `refactor(stage1): 15.13 sidebar tests`
- [ ] **15.14 [V] Phase 15 exit.** `G-UI` (full); `git tag phase-15-done`; **[H]** smoke (Appendix B, all). Commit: none.

---

## PHASE 16: FINAL AUDIT, DOCS, RELEASE CHECK

- [ ] **16.1 [W] `App.jsx` imports feature pages directly** (replace each `./pages/X` import by the `features/.../XPage.jsx` path, one file edit). Update the `Cur*` imports in `src/__tests__/diff/*.test.jsx` the same way (tests are allowed to change in this step only for import paths). Verify: `G-UI`. Commit: `refactor(stage1): 16.1 App imports feature pages`
- [ ] **16.2 [R] Delete the `src/pages/*` shims** after `node scripts/refactor/unused.cjs src/App.jsx` and a search show zero remaining importers. Verify: `G-UI`. Commit: `refactor(stage1): 16.2 remove page shims`
- [ ] **16.3 [V] Strict audit.** Set `frontendExempt` to `[]` and `backendExempt` to `[]`; run `node scripts/verify/layers.cjs --strict` (no file over 300 lines except `src/utils/changelog.js`) and `node scripts/refactor/loc.cjs`. Fix only violations in files this plan created or reduced; for a file that is still over 300 lines, report the file and stop for the user's decision. Verify: `OK layers (strict)`. Commit: `refactor(stage1): 16.3 strict audit`
- [ ] **16.4 [A] Architecture docs.** Create `docs/ARCHITECTURE.md` (layer diagram from Section 3, dependency rules, how to add a channel: repo -> service -> container -> ipc -> preload note, how to run the gates) and `docs/refactor/STAGE2-GUIDE.md` (Section 6 table with the final file paths). No long dashes. Verify: `node scripts/verify/no-long-dash.cjs`. Commit: `refactor(stage1): 16.4 architecture docs`
- [ ] **16.5 [V] Full regression.** Run `G-ALL`, then `node scripts/verify/diff-ipc.cjs --self`, then `node scripts/verify/frozen-hashes.cjs`, `node scripts/verify/api-facade.cjs`, `node scripts/verify/facade-coverage.cjs`. All must pass. Commit: none.
- [ ] **16.6 [V] Packaged build check.** Read `electron-builder.yml` for the output directory. Run `npx vite build` then `npx electron-builder --dir --publish never` (the only allowed use of electron-builder). Then create and run `scripts/verify/packaged-assets.cjs <outputDir>` which asserts, using F8, that `bill/bill.html` and `bill/logo.png` exist at the packaged location the receipt code resolves. If the build tool needs network or fails for environment reasons, STOP and report; the user runs it manually. Commit: `refactor(stage1): 16.6 packaged assets check`
- [ ] **16.7 [H] Final human acceptance.** Print Appendix B completely; the user runs the real app and signs off each item for `owner` and `reception`, then does a visual comparison of Dashboard, Clients, ClientProfile, Settings and a printed receipt against the baseline build. Wait for `CONTINUE`.
- [ ] **16.8 [V] Tag.** `git tag stage1-complete`. Print the Stage 1 summary: files created, LOC per old God file before and after, gates green. Stage 2 may now start from Section 6.

---
# SECTION 6: STAGE 2 SEAM MAP (COMMERCIAL SAAS READINESS)

Stage 1 builds seams, not features. Every seam below is an empty or pass-through hook that exists after Stage 1 and changes NO behavior. Stage 2 plugs into them without rewriting existing files.

## 6.1 Seam table

| Stage 2 feature (from the SaaS vision) | Seam created in Stage 1 | Where (Stage 1 step) | What Stage 2 adds (new files, no rewrite) |
| :--- | :--- | :--- | :--- |
| First-run online activation (vendor username and password, Supabase) | Ordered, empty list of async startup gates awaited by `main.js` BEFORE the window is created | `electron/bootstrap/startupGates.js` (1.1), called in `main.js` (1.21) | `electron/bootstrap/gates/licenseGate.js` registered with `registerGate(...)`; an activation window created by a new `bootstrap/activationWindow.js`; a blocked gate returns `{ ok: false, reason }` and `main.js` already quits cleanly |
| Renderer-side license screen and expiry lock | Pass-through wrapper around the whole route tree | `src/app/AppGate.jsx` (10.12) | `AppGate` renders an activation or "subscription expired" screen when a new `license:status` channel says so; children render unchanged otherwise |
| Anti-copy offline protection: lease token and `expires_at` encrypted with Electron `safeStorage` (DPAPI) | One module owns user-data paths; one repository owns key/value app settings; platform access goes through an adapter | `electron/core/paths.js` (1.16), `repositories/appSettings.repo.js` (2.6), `core/platform/electronPlatform.js` (8.2) | `electron/core/secureStore.js` (wraps `safeStorage.encryptString/decryptString`, stores the lease file in `userData`); a failed decrypt on another PC forces the activation gate |
| Single concurrent device (`is_logged_in`), "Logout and Transfer to Another PC" | Gate list plus ipc registration list | `startupGates.js`, `bootstrap/registerIpc.js` (1.20) | `licenseGate` marks the session in the cloud; a new `ipc/license.ipc.js` with `license:logoutTransfer` and a Settings button via a new `licenseApi.js`; the contract file `ipc-contract.json` is updated deliberately in that step (82 -> 83) |
| 100% offline during the subscription, no 48h lockout, no polling loops | No `setInterval` is added anywhere; timers exist only in the backup scheduler | `services/backup/backupScheduler.js` (8.9) | The lease check is a one-shot verification at launch (no interval) |
| Clock tamper protection (monotonic timestamp on every local transaction) | Single time source and a single transaction wrapper with a before-commit hook list | `electron/core/clock.js` (1.1), `electron/core/db/transaction.js` (1.2) | Replace the clock adapter with a monotonic, tamper-aware one persisted lazily; register `onBeforeCommit(db => writeLastSeen(db))`. NOTE: Stage 1 services still read time with `new Date()` (moved verbatim to avoid behavior change). The first Stage 2 step is a mechanical replacement of `new Date()` by `clock.now()` inside `services/*`, protected by the same 16 scenarios |
| Event-driven silent sync on exactly two events: app launch and Telegram backup dispatch (4-second timeout) | Event bus with the two events already emitted | `electron/core/events.js` (1.1), `app:launched` emitted by `main.js` (9.2), `backup:dispatched` emitted by `backupScheduler.js` (8.9) | One subscriber `licenseSync.js` listening to both events, using a `fetch` with `AbortController` (4s); applies remote plan extension or `Suspend` by updating the lease store and registering the gate result |
| Remote suspend by the vendor Admin Mobile App | Gate list plus event bus | same as above | Suspended state stored in the secure lease; `licenseGate` returns `{ ok: false, reason: 'suspended' }` at next launch |
| Dynamic Gym Identity (name, logo, phone) in the header and on receipts; locked System Identity (Gym Pro name, logo, Charcoal and Volt Lime theme) | Branding is read through one provider and the receipt template is a pure function | `electron/printing/brandingProvider.js` (7.4), `printing/receiptTemplate.js` (7.3), `core/resourcePaths.js` (7.2) | `brandingProvider.getBranding()` reads gym name, logo and phone from `settings` (through `appSettings.repo`); the template gains header (logo, name, phone), plain-text Member ID, issuing staff name, and the permanent footer `Powered by Gym Pro` (no barcodes or QR). `bill/bill.html` is changed deliberately and `frozen-hashes.json` is re-recorded in that step. The frontend reads the gym profile through a new `settingsApi.getGymProfile` |
| Recurring (not lifetime) licensing | Nothing to build in Stage 1 | n/a | `expires_at` and plan stored in the lease; gate compares against the monotonic clock |

## 6.2 What Stage 1 deliberately does NOT contain

No `licenseGuard`, `secureStore`, Supabase client, `safeStorage` call, activation UI, gym-profile settings UI, receipt footer, or new IPC channel. Empty placeholder files for those would be dead code and a trap for a weak model. The seams above are enough.

## 6.3 Test harness extensions for Stage 2

The Stage 2 plan adds scenarios (append-only, same harness): `16-license-activation` (fake cloud through `h.netHandler`), `17-offline-lease` (`h.offline(true)` plus a fake `safeStorage` stub in `fakeElectron.cjs`), `18-clock-rollback`, `19-receipt-branding`. The Stage 1 scenarios `00` to `15` stay unchanged as the regression suite; only the scenarios touched by an intentional change (for example `10-print`, `ipc-contract.json`) are updated, in the step that makes the change, with the user's approval.

---

# APPENDIX A: ONE-PAGE COMMAND CHEAT SHEET

| Need | Command |
| :--- | :--- |
| Quick check after any step | `node scripts/verify/gate.cjs fast` |
| Backend regression (all scenarios) | `node scripts/verify/gate.cjs main` |
| Backend regression, one scenario | `node scripts/verify/gate.cjs main --only=04` |
| UI regression | `node scripts/verify/gate.cjs ui` |
| UI regression, one page | `node scripts/verify/gate.cjs ui --only=dashboard` |
| Everything | `node scripts/verify/gate.cjs all` |
| Is a scenario deterministic? | `node scripts/verify/diff-ipc.cjs --only=04 --self` |
| Outline of a baseline file | `node scripts/refactor/outline.cjs .baseline/electron/ipc/clients.ipc.js` |
| Unused declarations in a file | `node scripts/refactor/unused.cjs electron/ipc/clients.ipc.js` |
| Biggest files | `node scripts/refactor/loc.cjs` |
| Rebuild the baseline copy | `node scripts/refactor/snapshot-baseline.cjs` |
| Undo a failed step (files of that step only) | `git restore <file>` and delete the new files created by the step |

# APPENDIX B: MANUAL SMOKE CHECKLIST (copy to `docs/refactor/SMOKE-CHECKLIST.md` in Step 0.36)

Run with `npm run dev` by the USER (never by Antigravity). Do each item as `owner` (first user) and as a `reception` account. Compare with how the baseline behaves.

**B1. Start and login**
- [ ] App opens without errors in the console; theme is Deep Charcoal with Volt Lime accent.
- [ ] Login works for owner and reception; wrong password shows the same error; sidebar shows version.
- [ ] Owner sees `Reports` and `Settings` in the sidebar; reception does not.

**B2. Reception shield**
- [ ] Dashboard (reception): no `TODAY'S REVENUE`, no `ACTIVE` card, no `RECENT ACTIVITY` (or the equivalent owner-only widgets), `EXPIRING SOON` is full width, `DEBTS` shows a member count without an `EGP` total.
- [ ] Clients (reception): no `ACTIVE` tab; `DEBTS` shows no `EGP` sum; if the `active` tab was selected as owner and you log in as reception, the tab shows `All`.
- [ ] Typing `/reports` route or clicking a stale link as reception does not show Reports.

**B3. Clients and navigation memory**
- [ ] Scroll the Dashboard, open a client, press Back: same scroll position.
- [ ] On Clients choose a filter tab and search, open a client, press Back: same tab, same search, same scroll.
- [ ] Add a client, edit a client, upload and remove a photo.

**B4. Subscriptions**
- [ ] Create, renew, edit a subscription; partial payment shows the right remaining debt; settle debt.
- [ ] Freeze timed and indefinite; unfreeze; a timed freeze that ended unfreezes after restart and shifts the end date.
- [ ] Check-in works. Reception cannot delete a subscription or a client (buttons hidden); owner can.

**B5. Receipt**
- [ ] Print a receipt (80mm): logo, details, amounts, remaining debt appear exactly as in the baseline.

**B6. Backup and Telegram**
- [ ] Create a backup, export full, restore, CSV exports, JSON export and import.
- [ ] Telegram: send code, confirm, test message, disconnect. With the network off, create backups; after reconnecting only the newest backup is sent.

**B7. Settings**
- [ ] Packages: create, edit, toggle, delete (owner only). WhatsApp templates save and load.
- [ ] Staff: only the first user shows `Protected`; other users have action buttons; adding staff creates `reception`; owner can delete staff.

**B8. Updates and packaging (end of project)**
- [ ] Update notification and download progress still appear (use `npm run test:serve-update` by hand if desired).
- [ ] Installer build runs and the installed app prints a receipt (assets resolved in the packaged build).

# APPENDIX C: TROUBLESHOOTING

| Symptom | Cause | Action |
| :--- | :--- | :--- |
| `Cannot find module 'electron'` or ABI error in harness | native module not rebuilt for Electron | User runs `npm run postinstall` manually; retry the step |
| Scenario broken on baseline | fake Electron lacks a stub or the seed is invalid | Fix only `fakeElectron.cjs` (add the exact missing API) or the scenario seed; max 3 attempts |
| `DIFF in <scenario>` after a wire step | behavior changed | Compare the new code with `.baseline` for the named path; common causes: forgot to pass an argument, changed order of reads/writes, changed an error message, lost a `try/catch`, prepared a statement at factory time |
| `LAYER VIOLATIONS` | a forbidden import or SQL in a layer | Move the code to the correct layer; do not add exemptions without the step saying so |
| `FROZEN FILE CHANGED` | an edit touched a frozen file | `git restore` that file |
| `vitest` snapshot differs only by ids | id counters | add the id pattern to `normalizeHtml` in `diffKit.jsx` (Phase 10 only) |
| UI diff only by whitespace | JSX reformatted | restore the original element order and text; `normalizeHtml` collapses whitespace but not text changes |
| Gate takes more than 5 minutes | many scenarios plus build | use `--only=` while iterating; run the full gate at phase exit |

# END OF REFACTORING_MASTER_PLAN.md
