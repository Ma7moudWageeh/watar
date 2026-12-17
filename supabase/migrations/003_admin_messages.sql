-- Stage 2 Upgrade: Admin In-App & Multi-Channel Messaging Tables
-- Additive Supabase Postgres schema. Strictly service_role only.

CREATE TABLE IF NOT EXISTS public.admin_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text,
  body text NOT NULL,
  target_mode text NOT NULL CHECK (target_mode IN ('filter', 'single_gym')),
  target_filter text CHECK (
    target_filter IS NULL OR target_filter IN ('all', 'active', 'expiring_soon', 'frozen', 'suspended')
  ),
  target_gym_id uuid REFERENCES public.gyms(id) ON DELETE SET NULL,
  channel text NOT NULL CHECK (channel IN ('telegram', 'in_app', 'both')),
  audience_role text NOT NULL DEFAULT 'owner_only' CHECK (audience_role IN ('owner_only', 'all_staff')),
  is_urgent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days')
);

CREATE TABLE IF NOT EXISTS public.admin_message_deliveries (
  message_id uuid NOT NULL REFERENCES public.admin_messages(id) ON DELETE CASCADE,
  gym_id uuid NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, gym_id)
);

CREATE INDEX IF NOT EXISTS idx_admin_message_deliveries_gym_created
  ON public.admin_message_deliveries (gym_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_messages_expires_at
  ON public.admin_messages (expires_at DESC);

ALTER TABLE public.admin_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_message_deliveries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_messages FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.admin_message_deliveries FROM PUBLIC, anon, authenticated;

GRANT ALL ON TABLE public.admin_messages TO service_role;
GRANT ALL ON TABLE public.admin_message_deliveries TO service_role;
