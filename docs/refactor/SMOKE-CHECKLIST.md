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
