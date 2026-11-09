# Stage 2 Implementation Guide -- Commercial SaaS Readiness

Stage 1 refactoring established clean architectural seams throughout Gym Pro without changing any business behavior or database schemas.
Stage 2 connects to these seams to add commercial licensing, cloud sync, and dynamic gym identity.

---

## 1. Stage 2 Seam Map

| Stage 2 Feature | Seam Created in Stage 1 | File Path | What Stage 2 Adds (Zero Rewrites) |
| :--- | :--- | :--- | :--- |
| First-run online activation (Supabase credentials) | Async startup gates pipeline | `electron/bootstrap/startupGates.js`, called in `electron/main.js` | Create `electron/bootstrap/gates/licenseGate.js` and register with `registerGate(...)`. Create activation window via `bootstrap/activationWindow.js`. |
| Renderer-side license screen and expiry lock | Component pass-through seam | `src/app/AppGate.jsx` (wrapping route tree) | `AppGate` renders activation or expiry banner when notified by `license:status` push event. |
| Anti-copy offline protection (lease token and expiry via DPAPI) | User data paths and key/value app settings | `electron/core/paths.js`, `electron/repositories/appSettings.repo.js`, `electron/core/platform/electronPlatform.js` | Create `electron/core/secureStore.js` wrapping `safeStorage.encryptString` and `safeStorage.decryptString` to persist encrypted lease file in `userData`. |
| Single concurrent device, "Logout and Transfer PC" | Gate list plus IPC registration pipeline | `electron/bootstrap/startupGates.js`, `electron/bootstrap/registerIpc.js` | Add `electron/ipc/license.ipc.js` with `license:logoutTransfer`, exposing button in Settings via `licenseApi.js`. Contract expands from 82 to 83 channels. |
| 100% offline during subscription (no polling loops) | Centralized backup timers | `electron/services/backup/backupScheduler.js` | Lease check is a one-shot validation at launch. No interval timers or 48-hour network locks. |
| Clock tamper protection (monotonic timestamp per transaction) | Single clock interface and transaction hook list | `electron/core/clock.js`, `electron/core/db/transaction.js` | Replace clock adapter with monotonic tamper-aware clock; register `onBeforeCommit(db => writeLastSeen(db))`. |
| Event-driven silent sync (launch & backup dispatch, 4s timeout) | Event bus with emitted events | `electron/core/events.js`, `app:launched` in `main.js`, `backup:dispatched` in `backupScheduler.js` | Subscribe `licenseSync.js` to both events using `fetch` with 4-second `AbortController`. Updates local lease store silently. |
| Remote suspend by vendor Admin mobile app | Startup gates and event bus | `electron/bootstrap/startupGates.js`, `electron/core/events.js` | Suspended state saved in secure lease; `licenseGate` returns `{ ok: false, reason: 'suspended' }` at next launch. |
| Dynamic Gym Identity (name, logo, phone) on UI and thermal receipts | Branding provider seam and pure receipt template | `electron/printing/brandingProvider.js`, `electron/printing/receiptTemplate.js`, `electron/core/resourcePaths.js` | `brandingProvider.getBranding()` loads gym profile from `appSettings.repo`. Template renders custom header and member ID while locking footer to `Powered by Gym Pro`. |

---

## 2. What Stage 1 Deliberately Excluded

To ensure strict zero-regression behavior in Stage 1, the following are not present in Stage 1 and must be introduced in Stage 2:
- No `licenseGuard` or Supabase network client.
- No `safeStorage` DPAPI encryption calls.
- No activation dialog or trial expiry lock screens.
- No gym profile settings tab or receipt footer modifications.
- No new IPC channels (the 82 IPC channels are strictly frozen throughout Stage 1).

---

## 3. Test Harness Extensions for Stage 2

Stage 2 scenarios append cleanly to the existing test harness without modifying existing scenarios `00` through `15`:
- `16-license-activation`: Tests online first-run activation with fake cloud responses (`h.netHandler`).
- `17-offline-lease`: Tests offline license validation and local lease validation (`h.offline(true)` with fake `safeStorage` in `fakeElectron.cjs`).
- `18-clock-rollback`: Tests system clock rollback detection and tamper lockout.
- `19-receipt-branding`: Tests dynamic branding interpolation in thermal receipts.
