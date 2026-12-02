# Stage 2 Cloud Backend Setup Guide (Supabase + Telegram)

This guide deploys the Stage 2 licensing database schema, Ed25519 signing keys, Edge Functions, daily cron alerts, and Private Admin Telegram Bot webhook.

---

## 1. Prerequisites

- [Supabase CLI](https://supabase.com/docs/guides/cli) installed (`npm install -g supabase` or `winget install Supabase.CLI`)
- Node.js 20+ (included in this workspace)
- A Supabase project created in the Supabase Dashboard (note your `<PROJECT_REF>`, e.g. `abcdefghijklmnop`)
- Two Telegram Bots:
  1. **Private Admin Control Bot** (create via `@BotFather` with `/newbot`, e.g. `@GymProVendorAdminBot`) -> keep token as `TELEGRAM_ADMIN_BOT_TOKEN`.
  2. **Existing Client Backup Bot** (`@AlphaSupportingBot` used by the desktop Backup tab) -> keep token as `TELEGRAM_BACKUP_BOT_TOKEN`.

---

## 2. Link Project & Apply SQL Migration

From the repository root (`d:\Projects\gym-pro`):

```powershell
supabase login
supabase link --project-ref <PROJECT_REF>
supabase db push
```

Alternatively, paste and run the contents of [`supabase/migrations/001_stage2_licensing.sql`](../../supabase/migrations/001_stage2_licensing.sql) directly in the Supabase Dashboard **SQL Editor**.

Verify all 5 tables exist with RLS enabled (`gyms`, `licenses`, `sessions`, `audit_logs`, `admin_bot_state`) and `one_active_session_per_gym` partial unique index is present.

---

## 3. Generate Ed25519 Signing Keys

Run the local keypair generator:

```powershell
node scripts/stage2/generate-keys.cjs
```

- Save the printed **SPKI Public Key** carefully -- you will embed ONLY the **Public Key** inside `electron/domain/licenseVerifier.js` in Phase S2.2.
- Keep the **PKCS#8 Private Key** completely confidential (`LICENSE_ED25519_PRIVATE_KEY`) -- NEVER commit it to Git or put it in desktop source files.

---

## 4. Find Your Admin Telegram Chat ID

1. Open your newly created Admin Bot on Telegram and tap **Start** (important so Telegram allows it to message you!).
2. Send a message to `@userinfobot` (or visit `https://api.telegram.org/bot<TELEGRAM_ADMIN_BOT_TOKEN>/getUpdates`) to find your numeric Chat ID (e.g. `123456789`).

---

## 5. Set Supabase Edge Function Secrets

Run from the repository root (replace `<...>` with real values):

```powershell
supabase secrets set `
  LICENSE_ED25519_PRIVATE_KEY="<PKCS8_BASE64_PRIVATE_KEY>" `
  TELEGRAM_ADMIN_BOT_TOKEN="<ADMIN_BOT_TOKEN>" `
  TELEGRAM_ADMIN_CHAT_ID="<YOUR_NUMERIC_TELEGRAM_CHAT_ID>" `
  TELEGRAM_BACKUP_BOT_TOKEN="<EXISTING_CLIENT_BACKUP_BOT_TOKEN>" `
  CRON_SECRET="<RANDOM_32_CHAR_HEX_STRING>" `
  TELEGRAM_WEBHOOK_SECRET="<OPTIONAL_RANDOM_SECRET_TOKEN>"
```

Confirm all secrets are registered (note `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically by Supabase):

```powershell
supabase secrets list
```

---

## 6. Deploy Edge Functions

Deploy all 5 functions (`verify_jwt = false` is configured in `supabase/config.toml`, and `--no-verify-jwt` is passed explicitly):

```powershell
supabase functions deploy license-activate --no-verify-jwt
supabase functions deploy license-heartbeat --no-verify-jwt
supabase functions deploy license-report-strike --no-verify-jwt
supabase functions deploy telegram-admin-webhook --no-verify-jwt
supabase functions deploy license-daily-alerts --no-verify-jwt
```

Endpoints will be live at:
- `https://<PROJECT_REF>.supabase.co/functions/v1/license-activate`
- `https://<PROJECT_REF>.supabase.co/functions/v1/license-heartbeat`
- `https://<PROJECT_REF>.supabase.co/functions/v1/license-report-strike`
- `https://<PROJECT_REF>.supabase.co/functions/v1/telegram-admin-webhook`
- `https://<PROJECT_REF>.supabase.co/functions/v1/license-daily-alerts`

---

## 7. Register Webhook Strictly on Admin Bot ONLY

**CRITICAL WARNING**:
Register the webhook **ONLY on `TELEGRAM_ADMIN_BOT_TOKEN`**.
**NEVER** run `setWebhook` or call `getUpdates` on `TELEGRAM_BACKUP_BOT_TOKEN` (`@AlphaSupportingBot`) from Supabase or any cloud service. The desktop client backup integration depends on the Backup Bot remaining webhook-free.

Run the curl/Invoke-RestMethod command for your Admin Bot (include `secret_token` if you set `TELEGRAM_WEBHOOK_SECRET`):

```powershell
$adminToken = "<ADMIN_BOT_TOKEN>"
$webhookUrl = "https://<PROJECT_REF>.supabase.co/functions/v1/telegram-admin-webhook"
$webhookSecret = "<OPTIONAL_RANDOM_SECRET_TOKEN>"

Invoke-RestMethod -Method Post `
  -Uri "https://api.telegram.org/bot$adminToken/setWebhook" `
  -ContentType "application/json" `
  -Body (@{ url = $webhookUrl; secret_token = $webhookSecret } | ConvertTo-Json)
```

Verify webhook status:

```powershell
Invoke-RestMethod "https://api.telegram.org/bot$adminToken/getWebhookInfo"
```

Open your Admin Bot on Telegram and send `/menu` -- you should receive the interactive **Gym Pro SaaS Control Center**.

---

## 8. Configure Daily Expiry & Silent-Offline Cron Job

Schedule `license-daily-alerts` to run once daily (e.g. `09:00 UTC`) using **Supabase Cron (`pg_cron` + `pg_net`)** in the SQL Editor (or via Supabase Dashboard Integrations -> Cron):

```sql
-- Enable extensions in Database -> Extensions first (pg_cron, pg_net)
SELECT cron.schedule(
  'gympro-daily-license-alerts',
  '0 9 * * *',
  $$
  SELECT net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/license-daily-alerts',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', '<CRON_SECRET>'
    ),
    body := '{}'::jsonb
  );
  $$
);
```

Test manually at any time:

```powershell
Invoke-RestMethod -Method Post `
  -Uri "https://<PROJECT_REF>.supabase.co/functions/v1/license-daily-alerts" `
  -Headers @{ "x-cron-secret" = "<CRON_SECRET>" }
```

---

## 9. Sanity Check Onboarding Flow

1. In your Admin Bot, run `/new_gym` and complete all 6 steps.
2. Run `/stats` to verify the newly onboarded active gym appears.
3. Run `/broadcast` -> select `All Linked Gyms` (if no gym has linked its Backup Bot Chat ID yet, it will safely confirm 0 linked targets without sending anything).
4. Try sending `/menu` from a different Telegram account -> confirm it is silently ignored with zero response.
