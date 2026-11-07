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
