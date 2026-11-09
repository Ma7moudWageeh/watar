# Gym Pro -- System Architecture Guide

## 1. Overview and Design Principles

Gym Pro is an offline-first desktop gym management system built with Electron, Node.js (CommonJS), SQLite (`better-sqlite3`), and React 19 (ESM).
Stage 1 refactoring decomposed legacy God files into strict architectural layers with zero behavior changes, zero regression, and byte-for-byte database parity.

---

## 2. Layer Diagram

### Backend (`electron/`, CommonJS)

```
                 +-----------------------------------+
                 |        electron/main.js           |
                 +-----------------+-----------------+
                                   |
                                   v
                 +-----------------------------------+
                 |    electron/bootstrap/container   |
                 +--------+-----------------+--------+
                          |                 |
                          v                 v
            +--------------------+   +--------------------+
            |  electron/ipc/     |   | electron/services/ |
            +--------------------+   +----+----------+----+
                                          |          |
                      +-------------------+          +-------------------+
                      |                                                  |
                      v                                                  v
            +--------------------+                             +--------------------+
            | electron/domain/   | (pure logic, no I/O)        | electron/repos/    | (SQL only)
            +--------------------+                             +---------+----------+
                                                                         |
                                                                         v
                                                               +--------------------+
                                                               | electron/core/db/  | (better-sqlite3)
                                                               +--------------------+
```

### Frontend (`src/`, ESM, React 19)

```
                 +-----------------------------------+
                 |             App.jsx               |
                 +-----------------+-----------------+
                                   |
                                   v
                 +-----------------------------------+
                 |    src/features/*/Page.jsx        |
                 +--------+-----------------+--------+
                          |                 |
                          v                 v
            +--------------------+   +--------------------+
            |  Feature Hooks     |   | Feature Components |
            +---------+----------+   +--------------------+
                      |
                      v
            +--------------------+
            |  src/services/api/ | (The ONLY layer using window.electronAPI)
            +--------------------+
```

---

## 3. Strict Dependency Rules

Enforced automatically by `scripts/verify/layers.cjs`:

### Backend Dependency Matrix

| Layer | Allowed Imports | Forbidden Imports |
| :--- | :--- | :--- |
| `ipc` | `bootstrap/container`, `services`, `utils`, `electron` | Raw SQL, `better-sqlite3`, domain calculations |
| `services` | `repositories`, `domain`, `utils`, `integrations`, `printing`, `core`, `services` | `electron`, raw SQL (`.prepare(`, `.exec(`), `core/db/*` (except `transaction.js`) |
| `repositories` | `core/db`, `repositories` | `electron`, `fs`, crypto, domain business rules |
| `domain` | `domain`, `utils` | `fs`, `electron`, `better-sqlite3`, `Date.now()`, bare `new Date()` |
| `integrations` | `core`, `utils`, `integrations` | `electron`, raw SQL |
| `printing` | `domain`, `core`, `utils`, `electron` | Raw SQL |
| `core` | `core`, `utils`, `electron` | `services`, `repositories` |
| `bootstrap` | All layers | None |

### Frontend Dependency Matrix

1. `window.electronAPI` is strictly prohibited outside `src/services/api/`.
2. Feature UI components (`src/features/*/components/*`) must not import `src/services/api`. All API communication flows through feature hooks (`src/features/*/hooks/*`).
3. Domain utilities (`src/domain/`) must be pure and must not import React or API services.

---

## 4. How to Add a New IPC Channel

To add a new IPC channel (e.g. `clients:exportVCard`):

1. **Repository** (`electron/repositories/clients.repo.js`):
   - Add database queries inside the repository function.
   - Must use parameterized queries (`db.prepare(...)`).

2. **Domain Rule** (if pure calculation/validation is needed):
   - Add in `electron/domain/`. No side effects, no database access.

3. **Service** (`electron/services/clients.service.js`):
   - Add orchestration method. Wrap multi-table writes in `withTransaction(db, ...)`.
   - Check RBAC permissions using `domain/permissions.js` if the action is restricted.

4. **Container Wiring** (`electron/bootstrap/container.js`):
   - Ensure the repository and service are registered in the DI container.

5. **IPC Controller** (`electron/ipc/clients.ipc.js`):
   - Register channel with `ipcMain.handle('clients:exportVCard', async (_event, args) => ...)` through container.
   - Must be a thin adapter (< 10 LOC).

6. **Contract & Preload**:
   - Register channel in `electron/preload.js` and `docs/refactor/ipc-contract.json`.
   - Add frontend facade wrapper in `src/services/api/clientsApi.js`.

---

## 5. Verification Commands and Gates

| Goal | Command |
| :--- | :--- |
| Fast pre-commit check | `node scripts/verify/gate.cjs fast` |
| Backend differential regression (all 17 scenarios) | `node scripts/verify/gate.cjs main` |
| Backend differential regression (single scenario) | `node scripts/verify/gate.cjs main --only=04` |
| Frontend differential regression (all pages) | `node scripts/verify/gate.cjs ui` |
| Frontend differential regression (single page) | `node scripts/verify/gate.cjs ui --only=dashboard` |
| Full system gate check | `node scripts/verify/gate.cjs all` |
| Architecture layer validation | `node scripts/verify/layers.cjs` |
| API facade method verification | `node scripts/verify/api-facade.cjs` |
| API facade coverage check | `node scripts/verify/facade-coverage.cjs` |
| Frozen asset hash validation | `node scripts/verify/frozen-hashes.cjs` |
| No long dash character audit | `node scripts/verify/no-long-dash.cjs` |
| Packaged asset resolution check | `node scripts/verify/packaged-assets.cjs` |
