# WATAR Stage 2 - Operator & Admin Operations Guide

This runbook covers daily commercial license administration via **WATAR Admin** (`@GymAdmin_1Bot`), automated Telegram alert handling, broadcast messaging via the Backup Bot (`@WatarSystemBot`), and desktop troubleshooting.

---

## 1. Daily SaaS Operations via WATAR Admin (`@GymAdmin_1Bot`)

Only messages from the configured `TELEGRAM_ADMIN_CHAT_ID` are processed by `telegram-admin-webhook`; all other chats are ignored silently. Send `/menu` or `/help` anytime for inline controls.

### Onboard a New Gym (`/new_gym`)
Interactive 6-step wizard:
1. Run `/new_gym`.
2. Enter **Gym Name** -> **Owner Name** -> **Phone** -> **Login Email** -> **Password** (min 8 chars).
3. Tap the plan button (**Monthly**, **Quarterly**, or **Yearly**).
4. Share the login email/password with the gym owner to activate WATAR Desktop (14-day offline lease begins automatically).

### Inspect Gyms & Stats
- `/stats`: Live totals (active, grace, expiring soon, expired, frozen, suspended, active PC sessions).
- `/gyms [page]`: Paginated list of gyms; tap any gym to open its interactive management card.
- `/gym <name|email|phone|id>`: Open a single gym card (or pick from matching results).
- `/logs [gym query]`: View the latest 10 `audit_logs` events globally or for one gym.

### Subscription & Grace Management
- **Extend Subscription**: `/extend <gym query> <days>` (e.g. `/extend Alpha Gym 30`) or tap **+30d / +90d / Custom Extend** on the gym card. Shifts `subscription_ends_at` forward cleanly.
- **Custom Grace Period**: `/grace <gym query> <days>` (e.g. `/grace Alpha Gym 7` or `0` to disable grace) or tap **Grace Days** on the card. Defaults by plan (`monthly = 3d`, `quarterly = 7d`, `yearly = 14d`).
- **Freeze / Unfreeze**: `/freeze <gym query>` pauses billing without wiping data; `/unfreeze <gym query>` restores active status and shifts `subscription_ends_at` forward automatically.
- **Suspend / Re-Activate**: `/suspend <gym query>` locks desktop access immediately on next heartbeat (`SUSPENDED`); `/activate <gym query>` restores active status.

### PC Sessions, Transfers & Credentials
- **Unlink Lost or Broken PC**: `/unlink <gym query>` (or **Unlink PC** button) deactivates active sessions so the gym can sign in cleanly on a new machine without consuming a transfer.
- **Reset Monthly Transfers**: `/reset_transfers <gym query>` resets the 30-day self-transfer counter back to `0/2` when an owner hits the 2-transfer cap legitimately.
- **Reset Cloud License Password**: `/reset_pass <gym query>` -> enter a new password (min 8 chars) to update the gym's Supabase Auth credentials directly.

### Targeted Client Broadcasts (`/broadcast`)
1. Run `/broadcast` in WATAR Admin (`@GymAdmin_1Bot`).
2. Choose target audience (**All Linked**, **Active**, **Expiring Soon <= 5d**, or **In Grace / Expired**).
3. Send the announcement message -> review recipient preview -> tap **Confirm Send**.
4. Delivery runs via `TELEGRAM_BACKUP_BOT_TOKEN` (`@WatarSystemBot`) to gyms that have linked `telegram_chat_id`, pacing sends with per-chat isolation for blocked/unreachable users.

---

## 2. Automated Alerts Reference (WATAR Admin / `@GymAdmin_1Bot`)

| Alert | Trigger | Action / Response |
| :--- | :--- | :--- |
| **Device Self-Transfer** | Gym confirms sign-in on a new PC (`TRANSFER_REQUIRED` -> `confirm_transfer: true`). Shows old device, new device, and `used/2` monthly count. | Normal when replacing hardware. Investigate if unexpected or if `2/2` transfers are exceeded repeatedly. Use `/reset_transfers` only after owner verification. |
| **Clock Tamper Strike** | Desktop detects OS clock rollback (`> 5m` backward against `hrtime`/SQLite/Vault). Offline `2nd` strike locks the app (`CLOCK_TAMPERED`) and queues `license-report-strike`. | Instruct the owner to fix Windows date/time ("Set time automatically") and click **Sync License Online**. Repeated intentional strikes indicate possible tampering. |
| **5-Day Expiry Reminder** | Daily cron (`license-daily-alerts`) detects active license with `<= 5 days` left or inside active `grace_period` (23h cooldown per gym). | Contact the gym owner proactively to confirm renewal, then run `/extend <gym> <days>`. |
| **10-Day Offline Silence** | Daily cron detects an active session with no `license-heartbeat` for `>= 10 days`. | Reach out to confirm PC connectivity before the 14-day offline lease expires and blocks the front desk. |

---

## 3. Client Troubleshooting Quick Reference

- **"Offline Lease Expired" (`LEASE_EXPIRED`) after >14 days offline**:
  Connect the reception PC briefly to Wi-Fi/hotspot, then click **Sync License Online** on the lock screen (issues a fresh 14-day signed lease immediately).
- **"System Clock Tampering Detected" (`CLOCK_TAMPERED`)**:
  Open Windows **Settings -> Time & Language -> Date & Time**, enable **Set time automatically** and click **Sync now** (or verify CMOS battery if time resets after power loss), then click **Sync License Online** in WATAR.
- **Emergency Data Access While Locked**:
  Every post-activation lock screen (`CLOCK_TAMPERED`, `LEASE_EXPIRED`, `FROZEN`, `SUSPENDED`, `EXPIRED`) keeps the **Export Full Backup (ZIP)** button active (`allowBackupExport: true`), allowing immediate export of SQLite data, member photos, and receipt branding assets.
- **Replacing a Stolen / Dead PC**:
  If the owner still has `1+` of `2` monthly transfers left, they can sign in on the new PC and click **Confirm Transfer to This PC**. Otherwise run `/unlink <gym>` and `/reset_transfers <gym>` in `@GymAdmin_1Bot`.
