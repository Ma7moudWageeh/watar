# WATAR - Rebranding & UI Alignment Master Plan

**Repository:** `d:\Projects\gym-pro`  
**Baseline Tag:** `stage2-complete`  
**Status:** `COMPLETE`  
**Target Brand:** `WATAR` (Arabic: `وَتَر`)  
**Goal:** Complete technical rebranding from `Gym Pro` to `WATAR` and align the entire desktop UI, design system, and 4-format receipt engine with WATAR Brand Guidelines v1.0 while keeping 100% of Stage 1 & Stage 2 architecture, security, and tests green.

---

## Global Non-Negotiable Rules (Applies to Every Phase)

1. **Zero Architecture Regression:**
   - Do NOT bypass `src/services/api/` (zero direct `window.electronAPI` calls in components).
   - Keep modified/new files clean and modular (respect existing line limits and layered boundaries).
   - Do NOT modify `.baseline/` (frozen Stage 1 historical snapshot).
   - Do NOT weaken `layers.cjs`, `api-facade.cjs`, `facade-coverage.cjs`, `ipc-contract.cjs`, `no-secrets.cjs`, or `no-long-dash.cjs`.
2. **Strict Brand Copy Rules:**
   - English brand name is ALWAYS uppercase: `WATAR` (never `Watar` or `watar` in UI copy).
   - Arabic brand name is ALWAYS written with taa mabsoota: `وَتَر` (never `وتة`).
   - Zero em-dashes (`—`) anywhere in code, UI copy, or docs (use `-` or `:`).
   - Zero emojis or neon/glow effects in UI copy or styling.
3. **Strict Visual System (Flat Dark-First Aesthetic):**
   - Base Background: `#111111`
   - Primary Surface (Sidebar / Panels): `#161717`
   - Elevated Card Surface: `#202222`
   - Structural Borders: `1px solid #2A2C2C` (Active border: `2px solid #CCFF00`)
   - Accent Color: Volt Lime `#CCFF00` (Strict 10% rule: Primary CTA with `#111111` text, active tab indicator, and vertical tension divider only. NEVER white text on `#CCFF00`).
   - Semantic Status Badges:
     - Active: `#10B981`
     - Expiring Soon: `#F97316`
     - Expired: `#F43F5E`
     - Birthday: `#FACC15`
     - Frozen: `#38BDF8`
   - Flat Design: Strip all legacy gradients, heavy drop-shadows, glassmorphism, and neon glows.
   - Typography: `Inter` (English + `tabular-nums` for all numbers/KPIs/tables) + `IBM Plex Sans Arabic` (Arabic text).
   - Icons: `lucide-react` standardized at `strokeWidth={2}`.
4. **Execution Discipline:**
   - Execute ONE phase at a time.
   - Tick `- [x]` for completed items, run all verification commands for that phase, commit cleanly, print a concise Phase Report, and STOP awaiting `CONTINUE`.

---

## Phase 0: Pre-Flight Audit & Brand Assets Setup

**Objective:** Confirm clean workspace, wire official WATAR logo assets, and map every remaining `Gym Pro` / `Alpha Gym` reference.

- [x] **0.1 Git & Baseline Check:** Confirm `git status` is clean on `stage2-complete` (or current branch).
- [x] **0.2 Brand Assets Directory:** Verify or create `src/assets/branding/` and `build/` containing the official transparent WATAR assets:
  - `watar-logo-primary.svg` / `.png` (Bilingual primary wordmark for Login, AppGate, Sidebar)
  - `watar-icon-filled.png` & `build/icon.ico` (Windows app icon & taskbar icon, 16-256px)
  - `watar-receipt-1bit.png` (Pure `#000000` 1-bit monochrome logo for default thermal receipts)
  *(Note: If any asset file is missing from disk, list the exact missing filenames in the report and use a clean temporary placeholder path without inventing fake text-only logos.)*
- [x] **0.3 Reference Audit:** Run a targeted search across `electron/`, `src/`, `package.json`, `electron-builder.yml`, and `index.html` for `Gym Pro`, `gym-pro`, `gympro`, and `Alpha Gym`. List all files to be updated in Phases 1-4.

**Verification:**
- `node scripts/verify/no-long-dash.cjs`
- `node scripts/verify/gate.cjs fast`

**Commit:** `chore(watar): phase 0 pre-flight audit and brand asset paths`

---

## Phase 1: Core Identity, Registry Vault & Packaging

**Objective:** Switch all system-level identifiers, paths, and metadata from `Gym Pro` to `WATAR`.

- [x] **1.1 App Metadata (`package.json` & `electron-builder.yml`):**
  - Update `productName` to `WATAR`, `appId` to `com.watar.desktop`, and Windows executable / installer naming to `WATAR`.
  - Point Windows icon config to `build/icon.ico`.
- [x] **1.2 License Vault Path (`electron/licensing/licenseConfig.js`):**
  - Update Windows Registry vault path from `HKCU\Software\GymPro\Vault` to `HKCU\Software\Watar\Vault`.
- [x] **1.3 Local Database & UserData Path (`electron/core/db/paths.js` or `electron/db.js`):**
  - Update local SQLite database filename to `watar.db` (keep WAL mode and AppData isolation intact).
- [x] **1.4 Window & Document Title (`index.html` & `electron/bootstrap/createWindow.js`):**
  - Set `<title>WATAR</title>` and Electron `BrowserWindow` title/icon to `WATAR` and `build/icon.ico`.
- [x] **1.5 Security & Contract Sync:**
  - Ensure `no-secrets.cjs` and `frozen-hashes.cjs` (if applicable) remain valid.

**Verification:**
- `node scripts/verify/no-secrets.cjs`
- `node scripts/verify/no-long-dash.cjs`
- `node scripts/verify/layers.cjs`
- `node scripts/verify/gate.cjs fast`

**Commit:** `feat(watar): phase 1 core identity, registry vault, db path, and packaging`

---

## Phase 2: Design System & Typography Alignment

**Objective:** Lock down the WATAR Flat Dark-First Design System in CSS and Tailwind config.

- [x] **2.1 Fonts Integration (`index.html` / `src/index.css`):**
  - Load and configure `Inter` (weights 400, 500, 600, 700, 800) and `IBM Plex Sans Arabic` (weights 400, 500, 600, 700).
  - Set default font stack: `'Inter', 'IBM Plex Sans Arabic', system-ui, sans-serif`.
  - Add utility/default `font-variant-numeric: tabular-nums` for KPI counters, prices, dates, and table numerals.
- [x] **2.2 Design Tokens (`src/index.css` & `tailwind.config.js`):**
  - Define exact WATAR surface and border tokens:
    - `--watar-bg: #111111`
    - `--watar-surface: #161717`
    - `--watar-elevated: #202222`
    - `--watar-border: #2A2C2C`
    - `--watar-accent: #CCFF00`
    - `--watar-accent-text: #111111`
  - Standardize scrollbars, focus rings (`#CCFF00` 2px), and flat card utility styles.
- [x] **2.3 Strip Legacy Visual Noise:**
  - Remove any global neon glow, gradient background, or heavy drop-shadow utilities in `src/index.css`.

**Verification:**
- `npx vite build`
- `node scripts/verify/no-long-dash.cjs`
- `node scripts/verify/gate.cjs fast`

**Commit:** `feat(watar): phase 2 design system tokens, typography, and flat dark theme`

---

## Phase 3: UI Upgrade - Shell, Auth & License Gates

**Objective:** Upgrade all entry screens, navigation chrome, and license lock screens to WATAR Brand Guidelines v1.0.

- [x] **3.1 License Gate (`src/features/licensing/AppGate.jsx` & subcomponents):**
  - Replace `Activate Gym Pro` and all `Gym Pro` copy with `WATAR`.
  - Display official WATAR logo in the header of Activation, Device Transfer, and Lock screens (`FROZEN`, `SUSPENDED`, `EXPIRED`, `LEASE_EXPIRED`, `CLOCK_TAMPERED`).
  - Apply flat `#161717` / `#202222` card styling with `1px solid #2A2C2C` borders and `#CCFF00` primary CTA (`text-[#111111]`).
  - **CRITICAL:** Preserve the working `Export Full Backup (ZIP)` button on all lock screens.
- [x] **3.2 Auth & Setup (`src/features/auth/LoginPage.jsx`, `SetupWizardPage.jsx`, `ForgotPasswordModal.jsx`):**
  - Place official WATAR logo cleanly in the auth card header.
  - Enforce flat inputs, crisp contrast, `#CCFF00` primary submit button with `#111111` text, and preserve Telegram OTP password recovery flow.
- [x] **3.3 App Shell (`Sidebar.jsx`, `TopNav.jsx`, `OwnerLicenseBanner.jsx`):**
  - Render official WATAR logo in Sidebar header.
  - Add the signature WATAR **Vertical Tension Divider** (`2px` `#CCFF00` left/start indicator bar) on the active navigation item.
  - Standardize all Lucide icons to `strokeWidth={2}`.
  - Ensure `OwnerLicenseBanner` strictly obeys the Reception Shield (hidden for `reception`, visible for `owner`).

**Verification:**
- `npx vite build`
- `node scripts/verify/api-facade.cjs`
- `node scripts/verify/layers.cjs`
- `node scripts/verify/no-long-dash.cjs`

**Commit:** `feat(watar): phase 3 shell, auth, and license gate UI alignment`

---

## Phase 4: UI Upgrade - Core Workspace, Settings & 4-Format Receipts

**Objective:** Polish all operational screens and update the 4-format receipt engine to `Powered by WATAR`.

- [x] **4.1 Dashboard (`src/features/dashboard/`):**
  - Apply flat `#202222` KPI cards with `1px solid #2A2C2C` borders and large `Inter` bold `tabular-nums` metrics.
  - Align `ExpiringSoonTable` and activity tables to flat dark rows and semantic status badges (`#F97316` Expiring, `#F43F5E` Expired, `#10B981` Active, `#FACC15` Birthday).
  - Preserve Reception Shield (zero financial totals visible to `reception`).
- [x] **4.2 Clients & Client Profile (`src/features/clients/` & `src/features/clientProfile/`):**
  - Standardize filter cards, status badges, WhatsApp contextual buttons, debt badges, and `WeightTrendChart` styling to WATAR tokens.
  - Strip any remaining gradients or neon glows from avatars and modals (`FreezeModal`, `RenewModal`, `SettleDebtModal`).
- [x] **4.3 Reports (`src/features/reports/`):**
  - Align Recharts colors, archive dropdown, and financial summary cards with WATAR dark surfaces and `#CCFF00` / semantic accents.
- [x] **4.4 Settings (`src/features/settings/`):**
  - Polish all tabs (`General`, `Packages`, `Expenses`, `Staff`, `Backup`, `WhatsApp`, `Receipt Branding`, `About`).
  - Replace all `Gym Pro` / `Alpha Gym` copy in `AboutSettingsTab` and `Receipt Branding` live preview with `WATAR`.
- [x] **4.5 Receipt Engine (`electron/printing/brandingProvider.js` & `electron/printing/receiptTemplate.js`):**
  - Update permanent footer across all 4 formats (`80mm`, `58mm`, `A5`, `A4` Dual Copy) to: `Powered by WATAR`.
  - Use the 1-bit monochrome WATAR logo (`#000000`) as the default fallback when a gym has not uploaded a custom logo.

**Verification:**
- `npx vite build`
- `node scripts/verify/api-facade.cjs`
- `node scripts/verify/facade-coverage.cjs`
- `node scripts/verify/layers.cjs`
- `node scripts/verify/no-long-dash.cjs`

**Commit:** `feat(watar): phase 4 workspace UI polish and Powered by WATAR receipts`

---

## Phase 5: Verification Gates, Test Sync & Release Readiness

**Objective:** Update brand-string test assertions, pass 100% of unit/integration/architecture gates, and verify unpacked production build.

- [x] **5.1 Sync Brand Assertions in Tests:**
  - Update `src/__tests__/unit/stage2AppGateAndReceipts.test.jsx`, `src/__tests__/integration/stage2EndToEndLifecycle.test.js`, and any other test asserting `Gym Pro`, `Powered by Gym Pro`, or `HKCU\Software\GymPro\Vault` to expect `WATAR`, `Powered by WATAR`, and `HKCU\Software\Watar\Vault`.
- [x] **5.2 Run Full Automated Test & Gate Suite:**
  - `npx vitest run src/__tests__/unit/stage2Licensing.test.js src/__tests__/unit/stage2LicenseService.test.js src/__tests__/unit/stage2AppGateAndReceipts.test.jsx src/__tests__/integration/stage2EndToEndLifecycle.test.js`
  - `node scripts/verify/layers.cjs`
  - `node scripts/verify/api-facade.cjs`
  - `node scripts/verify/facade-coverage.cjs`
  - `node scripts/run-in-electron-node.cjs scripts/verify/ipc-contract.cjs`
  - `node scripts/verify/no-secrets.cjs`
  - `node scripts/verify/no-long-dash.cjs`
  - `node scripts/verify/gate.cjs fast`
- [x] **5.3 Unpacked Production Build Verification:**
  - Run `npx electron-builder --win --dir` to confirm `WATAR.exe` compiles and packages cleanly with zero missing modules or broken asset paths.
  - Clean temporary `dist/win-unpacked` directory afterward so the working tree stays clean.
- [x] **5.4 Tag Milestone:**
  - Commit final updates and create tag `watar-v1.0.0-ui-ready`.

**Commit:** `chore(watar): phase 5 test sync, full verification, and unpacked build check`