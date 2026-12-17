# Stage 2 Master Plan: Commercial Hybrid SaaS

> **Baseline Anchor**: Built strictly on top of `stage1-complete` (commit `6eef966`, 17/17 Stage 1 scenarios passing, 82 IPC channels, 0 direct `window.electronAPI` calls outside `src/services/api/`).
> **Architecture References**: [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md) and [`docs/refactor/STAGE2-GUIDE.md`](../refactor/STAGE2-GUIDE.md).

---

## 1. Non-Negotiable Stage 1 Invariants

1. **Zero Stage 1 Regression**: All 17 Stage 1 integration scenarios (`00-boot` through `15-rbac-reception`), all 82 existing IPC channel contracts and return shapes, and all existing Vitest DOM differential tests (`src/__tests__/diff/*.diff.test.jsx`) must remain green throughout Stage 2.
2. **Database Isolation for Vault & Monotonic Clock**: The SQLite database (`gym-pro.db`) schema and user-data directory (`userData`) stay untouched by licensing metadata. The encrypted local Vault and monotonic clock state are stored separately in **Windows Registry (`HKCU\Software\GymPro\Vault`)**.
3. **Stage 1 Layer Boundaries (`scripts/verify/layers.cjs`)**:
   - `electron/domain/` remains 100% pure (no `fs`, no `electron`, no `better-sqlite3`, no `Date.now()`, no bare `new Date()`). Token payload checks and clock/grace math receive explicit timestamps as arguments.
   - `electron/core/` owns OS adapters (`safeStorage` DPAPI, Windows Registry storage, monotonic virtual clock ticker, event bus, paths).
   - `electron/integrations/` owns network HTTP calls (Supabase Edge Function HTTPS client with 4s `AbortController` timeout).
   - `electron/services/` owns licensing & branding orchestration without direct `electron` or raw SQL imports.
   - `electron/ipc/` remains thin (< 10 LOC per handler), wired via `electron/bootstrap/container.js`.
   - Frontend `window.electronAPI` calls remain exclusively in `src/services/api/`, and `src/features/*/components/*` never import `src/services/api/`.
4. **Test Harness Isolation**:
   - Stage 2 appends scenarios `16-license-activation`, `17-offline-lease`, `18-clock-rollback`, and `19-receipt-branding` without altering `00`..`15`.
   - When `scripts/verify/diff-ipc.cjs` runs Stage 1 regression scenarios (`00`..`15`) against both `.baseline/electron` and `electron`, the Stage 1 harness stubs an active local test Vault in `fakeElectron.cjs` (and silent no-op heartbeat transport) so the real Stage 2 code executes cleanly against a valid lease without emitting extra console/network/DB diffs.

---

## 2. Locked Stage 2 Architecture

### 2.1 Licensing Model (Account-Based Single Session)
- **Authentication**: Email + Password via Supabase Auth (NO hardware IDs / HWID, NO MAC addresses, NO WMI OS fingerprinting).
- **Installation Identity**: On first activation on a PC, the client generates a random UUID v4 (`installation_id`) and stores it inside the encrypted Registry Vault.
- **Single Active Session**: Enforced in Postgres by partial unique index `one_active_session_per_gym ON sessions (gym_id) WHERE is_active = true`.
- **Self-Transfer Limit**: If a gym owner signs in on a new PC while another `installation_id` holds an active session, `license-activate` returns `TRANSFER_REQUIRED` along with `active_device_label`, `last_heartbeat_at`, and `remaining_transfers`. On user confirmation (`confirm_transfer: true`), the old session is deactivated and the new PC activates atomically.
- **Transfer Quota**: Max **2 transfers per 30-day rolling window** (`max_transfers_per_month = 2`, resettable anytime by the admin via `/reset_transfers`).

### 2.2 Offline Lease & Ed25519 Signed Token
- **Asymmetric Verification**: Tokens are signed in Supabase Edge Functions using an **Ed25519** private key (`LICENSE_ED25519_PRIVATE_KEY` Secret) and verified offline inside `electron/domain/` using the bundled Ed25519 public key (no symmetric shared secrets in client binaries).
- **Token Wire Format**: `<payload_b64u>.<sig_b64u>` where `<payload_b64u>` is Base64URL(UTF-8 canonical JSON) and `<sig_b64u>` is Base64URL(Ed25519 signature over the UTF-8 bytes of `<payload_b64u>`).
- **Locked Payload Schema**:
  - `ver`: number (`1`)
  - `gym_id`: string (UUID)
  - `session_id`: string (UUID)
  - `installation_id`: string (UUID)
  - `status`: `'active' | 'frozen' | 'suspended' | 'expired'`
  - `plan_type`: `'monthly' | 'quarterly' | 'yearly' | 'custom'`
  - `subscription_ends_at`: string (ISO-8601 UTC)
  - `grace_period_days`: number (integer >= 0)
  - `lease_ends_at`: string (ISO-8601 UTC, always `server_utc + 14 days`)
  - `server_utc`: string (ISO-8601 UTC at signing time)
  - `iat`: number (Unix epoch seconds)
- **14-Day Offline Lease**: Every activation and successful heartbeat issues a fresh **14-day** offline lease. The desktop app runs 100% offline throughout the lease period with zero forced periodic lockouts or blocking UI network calls.

### 2.3 Subscription Lifecycle & Reception Shield
- **Statuses**: `active`, `frozen`, `suspended`, `expired`.
- **Dynamic Grace Period**: Each license stores `grace_period_days` (defaults: `monthly = 3`, `quarterly = 7`, `yearly = 14`; admin-overridable via `/grace`).
  - While `now <= subscription_ends_at`: normal `active` operation.
  - While `subscription_ends_at < now <= subscription_ends_at + grace_period_days`: app remains unlocked in `grace` state.
  - Past `subscription_ends_at + grace_period_days`: app transitions to `expired` lock screen.
  - Past `lease_ends_at` without a heartbeat: app enters `lease_expired` offline lock screen until a quick online sync renews the 14-day lease.
- **Freeze / Unfreeze**: Freezing stores `frozen_at` and sets `status = 'frozen'` (locks operational access). Unfreezing adds `(now - frozen_at)` onto `subscription_ends_at`, clears `frozen_at`, and restores `active`.
- **Mandatory Recovery Guarantee**: Any lock screen (`expired`, `frozen`, `suspended`, `lease_expired`, `tampered`) **ALWAYS** keeps a working **"Export Full Backup"** button (`backup:exportFull`) accessible so owners never lose access to their gym database and photos.
- **Owner-Only Warning Banners**: Expiring-soon reminders (`<= 5` days remaining) and active Grace Period warning banners are strictly **owner-only** (`user?.role?.toLowerCase() === 'owner'`) and must NEVER be displayed to `reception` accounts.

### 2.4 Local Vault & Anti-Tamper Monotonic Clock
- **Encrypted Vault**: Local license bundle (`token`, `session_id`, `installation_id`, `max_seen_utc`, `clock_strikes`, `tampered`, `pending_strike_report`) is serialized to JSON, encrypted using Electron `safeStorage.encryptString()` (Windows DPAPI tied to Windows user/machine), and persisted under **`HKCU\Software\GymPro\Vault`** in the Windows Registry. Moving the SQLite DB or registry binary to another machine/Windows user fails DPAPI decryption cleanly and prompts fresh activation.
- **Monotonic Clock Engine (`electron/core/clock.js`)**:
  - Boots against `max_seen_utc` from Vault and `server_utc` from token.
  - Uses **30-minute tolerance** (`nowUtc < max_seen_utc - 30 * 60 * 1000` detects rollback).
  - Maintains a running **virtual monotonic clock** anchored by `process.hrtime.bigint()` so local DB transactions (`onBeforeCommit` in `core/db/transaction.js`) advance monotonically even if the OS wall clock changes while the app is open.
- **2-Strike Offline Rollback Lock**:
  - **Strike 1**: Increments `clock_strikes = 1`, saves to Vault, dispatches `license-report-strike` immediately if online (or marks `pending_strike_report` for next sync), continues using monotonic virtual time safely.
  - **Strike 2**: Increments `clock_strikes = 2`, marks `tampered = true` in Vault, dispatches `license-report-strike` if online, and immediately shows the Tamper Lock Screen requiring an online heartbeat (`server_utc` check resets `clock_strikes = 0`, `tampered = false`, and updates `max_seen_utc`).

### 2.5 Silent Event-Driven Sync
- Integrated into Stage 1 seams (`app:launched` in `electron/main.js`, `backup:dispatched` in `electron/services/backup/backupScheduler.js`).
- Non-blocking background `license-heartbeat` request with **4-second `AbortController` timeout**.
- Silent on network error / offline; if online, renews 14-day Ed25519 lease, updates `last_heartbeat_at` and `last_app_version`, pushes local `telegram_chat_id` changes (set or cleared on disconnect), and sends any pending clock strike report.

### 2.6 Dynamic Receipt Branding & Multi-Paper Support
- **Locked System Chrome**: Application title, sidebar/login branding ("Gym Pro"), Charcoal/Volt Lime theme (`#111111` / `#CCFF00`), and receipt footer **`Powered by Gym Pro`** remain permanent and non-white-labelable.
- **Owner Receipt & Branding Settings (`Settings > Receipt & Branding`, owner-only)**:
  - Optional `gymName`, `tagline`, `phone`, `socialHandle`, custom `logo`.
  - Custom logo copied into `userData/branding/` and automatically included inside Full ZIP & Auto Backups (`zipBackup.service.js`).
  - Thermal logo rendering applies high-contrast grayscale filter (`grayscale(100%) contrast(150%)`) for monochrome thermal printers.
  - **Selectable Paper Sizes**:
    - `80mm` (default, standard 80mm thermal roll)
    - `58mm` (compact 58mm thermal roll)
    - `A5` (single A5 sheet)
    - `A4` (**dual-copy**: Member Copy + Gym Archive Copy rendered cleanly on a single A4 page)
- **Seam Integration**: `electron/printing/brandingProvider.js` loads gym branding + paper preference via `appSettings.repo`; `electron/printing/receiptTemplate.js` formats layout deterministically; `electron/printing/printWindow.js` passes paper dimensions to Electron `webContents.print()`.

### 2.7 Two-Bot Telegram Architecture
1. **Admin Control Bot (`TELEGRAM_ADMIN_BOT_TOKEN`)**:
   - Private Telegram bot deployed as Supabase Edge Function webhook (`telegram-admin-webhook`).
   - Strictly locked to `TELEGRAM_ADMIN_CHAT_ID`; all updates from any other chat ID are silently ignored (`200 OK`, zero side effects).
   - Executes shared Postgres admin RPCs and multi-step interactive flows persisted in `admin_bot_state` (`/menu`, `/stats`, `/gyms`, `/gym`, `/new_gym`, `/reset_pass`, `/extend`, `/grace`, `/freeze`, `/unfreeze`, `/suspend`, `/activate`, `/unlink`, `/reset_transfers`, `/logs`, `/broadcast`).
   - Receives real-time security & lifecycle alerts: self-transfer events, clock rollback strikes, 5-day expiry warnings, and 10-day silent offline alerts.
2. **Client Broadcast Delivery via Backup Bot (`TELEGRAM_BACKUP_BOT_TOKEN`)**:
   - Triggered **exclusively** from the Admin Bot (`/broadcast` -> select audience -> preview -> Confirm Send).
   - Uses the dedicated WATAR desktop Backup Bot (`@WatarSystemBot`) token stored in Supabase Secrets (`TELEGRAM_BACKUP_BOT_TOKEN`) strictly via Bot API `sendMessage` to gyms' synced `telegram_chat_id`s (~50ms pacing, per-chat `403` blocked/deleted isolation).
   - **CRITICAL CONSTRAINT**: Never register a webhook (`setWebhook`) or call `getUpdates` on `TELEGRAM_BACKUP_BOT_TOKEN` from Supabase; backup onboarding and delivery on desktop require webhook-free operation.

---

## 3. Mapping Stage 1 Seams to Stage 2 Targets

| Stage 1 Seam | Current Stage 1 Location | Stage 2 Role |
| :--- | :--- | :--- |
| Async startup gates | `electron/bootstrap/startupGates.js`, called in `electron/main.js` L33 | Registers `licenseGate` to load Registry Vault + Monotonic Clock before creating main window. |
| Event bus | `electron/core/events.js`, emitted by `main.js` & `backupScheduler.js` | Emits `app:launched` and `backup:dispatched` to trigger silent background `license-heartbeat`. |
| Clock & Tx hooks | `electron/core/clock.js`, `electron/core/db/transaction.js` | Upgraded to virtual `hrtime` monotonic clock + `onBeforeCommit` persistent clock advance. |
| Platform & settings | `electron/core/platform/electronPlatform.js`, `electron/repositories/appSettings.repo.js` | Provides OS paths & `settings` table key/values for gym branding/paper preferences without schema migration breaks. |
| DI Container & IPC | `electron/bootstrap/container.js`, `electron/bootstrap/registerIpc.js` | Registers `license.ipc.js` & licensing/branding services cleanly. |
| Renderer Gate | `src/App.jsx` (add `src/app/AppGate.jsx` wrapper in S2.4) | Guards routes with Activation Screen, Transfer Confirmation, Lock Screen (with Backup Export), and Owner Warning Banners. |
| Receipt Pipeline | `electron/printing/brandingProvider.js`, `receiptTemplate.js`, `printWindow.js` | Connects dynamic local branding, high-contrast thermal logo filter, `Powered by Gym Pro` footer, and `80mm`/`58mm`/`A5`/`A4` layouts. |

---

## 4. Five-Phase Execution Roadmap (`S2.1` to `S2.5`)

### Phase S2.1: Cloud Foundation (`supabase/`, `scripts/stage2/`, `docs/stage2/`)
- SQL schema & RLS migration `supabase/migrations/001_stage2_licensing.sql` (5 tables, partial unique index, strict RLS, 11+ shared Postgres RPCs).
- Ed25519 key generator `scripts/stage2/generate-keys.cjs`.
- Shared Deno Edge utilities (`supabase/functions/_shared/signing.ts`, `telegram.ts`).
- Client endpoints (`license-activate`, `license-heartbeat`, `license-report-strike`).
- Admin webhook (`telegram-admin-webhook`) + daily alerts cron (`license-daily-alerts`).
- Cloud deployment & cron runbook `docs/stage2/SUPABASE_SETUP.md`.
- **Gate**: Zero changes to `electron/` or `src/`; `node scripts/verify/gate.cjs fast` and `no-long-dash` green.

### Phase S2.2: Local Vault & Anti-Tamper Clock (`electron/domain/`, `electron/core/`)
- `electron/domain/licenseVerifier.js`: Pure Ed25519 SPKI verification and payload structural validation.
- `electron/domain/licenseRules.js`: Pure lifecycle state evaluator (`active`, `grace`, `frozen`, `suspended`, `expired`, `lease_expired`, `tampered`), remaining days calculation, rollback detection math (30-min tolerance, 2-strike policy).
- `electron/core/registryStore.js`: Safe non-shell adapter reading/writing `HKCU\Software\GymPro\Vault` via Windows `reg.exe`.
- `electron/core/vaultStore.js`: `safeStorage` DPAPI encryption/decryption wrapper persisted via `registryStore`.
- `electron/core/clock.js`: Upgraded virtual monotonic ticker anchored with `process.hrtime.bigint()`, wired into `core/db/transaction.js` `onBeforeCommit`.
- **Verification**: Unit tests + scenarios `17-offline-lease` and `18-clock-rollback` + `gate.cjs main`.

### Phase S2.3: Desktop Activation, Heartbeat & Telegram Sync (`electron/integrations/`, `services/`, `ipc/`, `bootstrap/`)
- `electron/integrations/supabase/licenseClient.js`: HTTPS client (`fetch` + 4s `AbortController`) for `license-activate`, `license-heartbeat`, `license-report-strike`.
- `electron/services/license.service.js`: Orchestrates login activation, `TRANSFER_REQUIRED` handling, Vault persistence, startup check, background heartbeat on `app:launched` & `backup:dispatched`, Telegram Chat ID sync (including disconnect clearing), clock strike reporting, and logout/transfer.
- `electron/bootstrap/gates/licenseGate.js`: Registered in `startupGates.js` during S2.3.
- `electron/ipc/license.ipc.js`, `electron/preload.js`, `src/services/api/licenseApi.js`, updated `docs/refactor/ipc-contract.json` & `frozen-hashes.json`.
- Allow `backup:exportFull` safely even when license gate is in locked mode.
- **Verification**: Scenario `16-license-activation` + `gate.cjs main` (00..15 unchanged, 16..18 passing).

### Phase S2.4: Lock Screen, Activation UI, Owner Banners & Self-Transfer (`src/app/`, `src/features/`)
- `src/app/AppGate.jsx` wrapping routes in `src/App.jsx` cleanly without altering Stage 1 differential DOM when unlocked.
- `src/features/license/`:
  - Activation Sign-In screen + Transfer Confirmation dialog showing active device, last heartbeat, and remaining monthly transfers (`X/2`).
  - Unified Lock Screen (`expired`, `frozen`, `suspended`, `lease_expired`, `tampered`) with working **"Export Full Backup"** button (`backupApi.exportFull`), "Re-check Online" button, and "Switch Account / Transfer" option.
  - **Owner-only** `< 5 days` expiry warning & Grace Period warning banners (verified hidden from `reception` role via Reception Shield UI tests).
  - Settings > Subscription & Device card displaying plan, expiry date, grace info, lease window, and manual "Logout & Transfer to Another PC" button (owner-only).
- **Verification**: Vitest differential + license UI suites + `gate.cjs ui`.

### Phase S2.5: Dynamic Receipt Branding & Multi-Paper Support (`electron/printing/`, `src/features/settings/`)
- Owner-only `Settings > Receipt & Branding` section (`gymName`, `tagline`, `phone`, `socialHandle`, custom logo stored in `userData/branding/`, paper size selector: `80mm`, `58mm`, `A5`, `A4`).
- `zipBackup.service.js`: Includes `userData/branding/` inside Full ZIP & Auto Backups and restores it seamlessly.
- `brandingProvider.js`: Reads saved branding from `appSettings.repo` and converts custom logo to high-contrast grayscale data URI (`bill/logo.png` fallback when unset).
- `receiptTemplate.js` + `bill/bill.html` + `printWindow.js`: Multi-paper templates (`80mm` thermal default, `58mm` narrow thermal, `A5`, and `A4` dual-copy Member + Gym Archive), high-contrast thermal logo filter, permanent `Powered by Gym Pro` footer.
- **Verification**: Scenario `19-receipt-branding`, `frozen-hashes.cjs` intentional update, and full `gate.cjs all` + packaged build smoke test.
