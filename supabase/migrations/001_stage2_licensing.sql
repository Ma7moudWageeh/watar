-- Stage 2: Commercial Hybrid SaaS Licensing, Sessions, Audit Logs & Admin Bot State
-- Additive Supabase Postgres schema. Isolated from desktop SQLite (gym-pro.db).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Core Tables
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.gyms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  owner_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  telegram_chat_id text,
  telegram_linked_at timestamptz,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.licenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id uuid NOT NULL UNIQUE REFERENCES public.gyms(id) ON DELETE CASCADE,
  plan_type text NOT NULL CHECK (plan_type IN ('monthly', 'quarterly', 'yearly', 'custom')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'suspended', 'expired')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  subscription_ends_at timestamptz NOT NULL,
  grace_period_days integer NOT NULL DEFAULT 3 CHECK (grace_period_days >= 0),
  frozen_at timestamptz,
  max_transfers_per_month integer NOT NULL DEFAULT 2 CHECK (max_transfers_per_month >= 0),
  transfers_used_count integer NOT NULL DEFAULT 0 CHECK (transfers_used_count >= 0),
  transfer_window_start timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id uuid NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  installation_id uuid NOT NULL,
  device_label text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  last_heartbeat_at timestamptz NOT NULL DEFAULT now(),
  last_app_version text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Single active PC session per gym invariant
CREATE UNIQUE INDEX IF NOT EXISTS one_active_session_per_gym
  ON public.sessions (gym_id)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_sessions_gym_active
  ON public.sessions (gym_id, is_active);

CREATE INDEX IF NOT EXISTS idx_licenses_status_ends_at
  ON public.licenses (status, subscription_ends_at);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id uuid REFERENCES public.gyms(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  actor text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_gym_created
  ON public.audit_logs (gym_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_event_created
  ON public.audit_logs (event_type, created_at DESC);

CREATE TABLE IF NOT EXISTS public.admin_bot_state (
  chat_id text PRIMARY KEY,
  flow text NOT NULL DEFAULT '',
  step text NOT NULL DEFAULT '',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. Strict Row Level Security (Edge Functions via service_role ONLY)
-- ----------------------------------------------------------------------------

ALTER TABLE public.gyms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_bot_state ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.gyms FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.licenses FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.sessions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.audit_logs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.admin_bot_state FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Pure Helpers & Shared Lifecycle Utilities
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.default_grace_days(p_plan_type text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_plan_type
    WHEN 'monthly' THEN 3
    WHEN 'quarterly' THEN 7
    WHEN 'yearly' THEN 14
    ELSE 3
  END;
$$;

CREATE OR REPLACE FUNCTION public.default_duration_days(p_plan_type text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_plan_type
    WHEN 'monthly' THEN 30
    WHEN 'quarterly' THEN 90
    WHEN 'yearly' THEN 365
    ELSE 30
  END;
$$;

CREATE OR REPLACE FUNCTION public.effective_license_status(
  p_status text,
  p_subscription_ends_at timestamptz,
  p_grace_period_days integer,
  p_now timestamptz DEFAULT now()
)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_status IN ('frozen', 'suspended', 'expired') THEN p_status
    WHEN p_subscription_ends_at + make_interval(days => GREATEST(COALESCE(p_grace_period_days, 0), 0)) < p_now THEN 'expired'
    ELSE 'active'
  END;
$$;

CREATE OR REPLACE FUNCTION public.get_gym_overview(p_gym_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'gym_id', g.id,
    'auth_user_id', g.auth_user_id,
    'email', COALESCE(u.email, ''),
    'name', g.name,
    'owner_name', g.owner_name,
    'phone', g.phone,
    'telegram_chat_id', g.telegram_chat_id,
    'telegram_linked_at', g.telegram_linked_at,
    'notes', g.notes,
    'created_at', g.created_at,
    'license', CASE WHEN l.id IS NULL THEN NULL ELSE jsonb_build_object(
      'id', l.id,
      'plan_type', l.plan_type,
      'status', l.status,
      'effective_status', public.effective_license_status(l.status, l.subscription_ends_at, l.grace_period_days, now()),
      'in_grace', (l.status = 'active' AND l.subscription_ends_at < now() AND l.subscription_ends_at + make_interval(days => l.grace_period_days) >= now()),
      'starts_at', l.starts_at,
      'subscription_ends_at', l.subscription_ends_at,
      'grace_period_days', l.grace_period_days,
      'frozen_at', l.frozen_at,
      'max_transfers_per_month', l.max_transfers_per_month,
      'transfers_used_count', CASE
        WHEN l.transfer_window_start IS NULL OR l.transfer_window_start <= now() - interval '30 days' THEN 0
        ELSE l.transfers_used_count
      END,
      'transfer_window_start', l.transfer_window_start,
      'updated_at', l.updated_at
    ) END,
    'active_session', CASE WHEN s.id IS NULL THEN NULL ELSE jsonb_build_object(
      'id', s.id,
      'installation_id', s.installation_id,
      'device_label', s.device_label,
      'last_heartbeat_at', s.last_heartbeat_at,
      'last_app_version', s.last_app_version,
      'created_at', s.created_at
    ) END
  )
  INTO v_result
  FROM public.gyms g
  LEFT JOIN auth.users u ON u.id = g.auth_user_id
  LEFT JOIN public.licenses l ON l.gym_id = g.id
  LEFT JOIN public.sessions s ON s.gym_id = g.id AND s.is_active = true
  WHERE g.id = p_gym_id;

  RETURN v_result;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Admin RPC Functions
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_create_gym_license(
  p_auth_user_id uuid,
  p_name text,
  p_owner_name text DEFAULT '',
  p_phone text DEFAULT '',
  p_plan_type text DEFAULT 'monthly',
  p_duration_days integer DEFAULT NULL,
  p_grace_period_days integer DEFAULT NULL,
  p_notes text DEFAULT '',
  p_actor text DEFAULT 'telegram_admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_plan text := COALESCE(NULLIF(btrim(p_plan_type), ''), 'monthly');
  v_days integer := COALESCE(p_duration_days, public.default_duration_days(v_plan));
  v_grace integer := COALESCE(p_grace_period_days, public.default_grace_days(v_plan));
  v_gym_id uuid;
  v_now timestamptz := now();
BEGIN
  IF v_plan NOT IN ('monthly', 'quarterly', 'yearly', 'custom') THEN
    RAISE EXCEPTION 'Invalid plan_type: %', v_plan;
  END IF;
  IF v_days <= 0 THEN
    RAISE EXCEPTION 'Duration days must be positive';
  END IF;
  IF v_grace < 0 THEN
    RAISE EXCEPTION 'Grace period days cannot be negative';
  END IF;
  IF p_name IS NULL OR btrim(p_name) = '' THEN
    RAISE EXCEPTION 'Gym name is required';
  END IF;

  INSERT INTO public.gyms (auth_user_id, name, owner_name, phone, notes, created_at)
  VALUES (
    p_auth_user_id,
    btrim(p_name),
    COALESCE(btrim(p_owner_name), ''),
    COALESCE(btrim(p_phone), ''),
    COALESCE(p_notes, ''),
    v_now
  )
  RETURNING id INTO v_gym_id;

  INSERT INTO public.licenses (
    gym_id, plan_type, status, starts_at, subscription_ends_at, grace_period_days, updated_at
  )
  VALUES (
    v_gym_id,
    v_plan,
    'active',
    v_now,
    v_now + make_interval(days => v_days),
    v_grace,
    v_now
  );

  INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
  VALUES (
    v_gym_id,
    'gym_created',
    COALESCE(p_actor, 'telegram_admin'),
    jsonb_build_object(
      'plan_type', v_plan,
      'duration_days', v_days,
      'grace_period_days', v_grace
    )
  );

  RETURN public.get_gym_overview(v_gym_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_extend_license(
  p_gym_id uuid,
  p_days integer,
  p_plan_type text DEFAULT NULL,
  p_actor text DEFAULT 'telegram_admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_lic public.licenses%ROWTYPE;
  v_now timestamptz := now();
  v_base timestamptz;
  v_new_end timestamptz;
  v_new_plan text;
  v_new_status text;
BEGIN
  IF p_days IS NULL OR p_days <= 0 THEN
    RAISE EXCEPTION 'Extension days must be greater than zero';
  END IF;

  SELECT * INTO v_lic FROM public.licenses WHERE gym_id = p_gym_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'License not found for gym %', p_gym_id;
  END IF;

  v_new_plan := COALESCE(NULLIF(btrim(p_plan_type), ''), v_lic.plan_type);
  IF v_new_plan NOT IN ('monthly', 'quarterly', 'yearly', 'custom') THEN
    RAISE EXCEPTION 'Invalid plan_type: %', v_new_plan;
  END IF;

  v_base := GREATEST(COALESCE(v_lic.subscription_ends_at, v_now), v_now);
  v_new_end := v_base + make_interval(days => p_days);
  v_new_status := CASE WHEN v_lic.status = 'expired' THEN 'active' ELSE v_lic.status END;

  UPDATE public.licenses
  SET
    subscription_ends_at = v_new_end,
    plan_type = v_new_plan,
    status = v_new_status,
    updated_at = v_now
  WHERE id = v_lic.id;

  INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
  VALUES (
    p_gym_id,
    'license_extended',
    COALESCE(p_actor, 'telegram_admin'),
    jsonb_build_object(
      'days_added', p_days,
      'previous_ends_at', v_lic.subscription_ends_at,
      'new_ends_at', v_new_end,
      'plan_type', v_new_plan
    )
  );

  RETURN public.get_gym_overview(p_gym_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_grace_period(
  p_gym_id uuid,
  p_grace_days integer,
  p_actor text DEFAULT 'telegram_admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_lic public.licenses%ROWTYPE;
BEGIN
  IF p_grace_days IS NULL OR p_grace_days < 0 THEN
    RAISE EXCEPTION 'Grace period days must be zero or positive';
  END IF;

  SELECT * INTO v_lic FROM public.licenses WHERE gym_id = p_gym_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'License not found for gym %', p_gym_id;
  END IF;

  UPDATE public.licenses
  SET grace_period_days = p_grace_days, updated_at = now()
  WHERE id = v_lic.id;

  INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
  VALUES (
    p_gym_id,
    'grace_period_updated',
    COALESCE(p_actor, 'telegram_admin'),
    jsonb_build_object(
      'previous_grace_days', v_lic.grace_period_days,
      'new_grace_days', p_grace_days
    )
  );

  RETURN public.get_gym_overview(p_gym_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_freeze_license(
  p_gym_id uuid,
  p_actor text DEFAULT 'telegram_admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_lic public.licenses%ROWTYPE;
  v_now timestamptz := now();
BEGIN
  SELECT * INTO v_lic FROM public.licenses WHERE gym_id = p_gym_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'License not found for gym %', p_gym_id;
  END IF;
  IF v_lic.status = 'frozen' THEN
    RETURN public.get_gym_overview(p_gym_id);
  END IF;
  IF v_lic.status = 'suspended' THEN
    RAISE EXCEPTION 'Cannot freeze a suspended license';
  END IF;

  UPDATE public.licenses
  SET status = 'frozen', frozen_at = v_now, updated_at = v_now
  WHERE id = v_lic.id;

  INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
  VALUES (
    p_gym_id,
    'license_frozen',
    COALESCE(p_actor, 'telegram_admin'),
    jsonb_build_object('frozen_at', v_now, 'previous_status', v_lic.status)
  );

  RETURN public.get_gym_overview(p_gym_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_unfreeze_license(
  p_gym_id uuid,
  p_actor text DEFAULT 'telegram_admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_lic public.licenses%ROWTYPE;
  v_now timestamptz := now();
  v_frozen_duration interval := interval '0 seconds';
  v_new_end timestamptz;
  v_new_status text;
BEGIN
  SELECT * INTO v_lic FROM public.licenses WHERE gym_id = p_gym_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'License not found for gym %', p_gym_id;
  END IF;
  IF v_lic.status <> 'frozen' THEN
    RAISE EXCEPTION 'License is not currently frozen (status: %)', v_lic.status;
  END IF;

  IF v_lic.frozen_at IS NOT NULL THEN
    v_frozen_duration := GREATEST(v_now - v_lic.frozen_at, interval '0 seconds');
  END IF;

  v_new_end := v_lic.subscription_ends_at + v_frozen_duration;
  v_new_status := CASE
    WHEN v_new_end + make_interval(days => v_lic.grace_period_days) >= v_now THEN 'active'
    ELSE 'expired'
  END;

  UPDATE public.licenses
  SET
    status = v_new_status,
    subscription_ends_at = v_new_end,
    frozen_at = NULL,
    updated_at = v_now
  WHERE id = v_lic.id;

  INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
  VALUES (
    p_gym_id,
    'license_unfrozen',
    COALESCE(p_actor, 'telegram_admin'),
    jsonb_build_object(
      'frozen_at', v_lic.frozen_at,
      'unfrozen_at', v_now,
      'frozen_duration_seconds', EXTRACT(EPOCH FROM v_frozen_duration),
      'new_subscription_ends_at', v_new_end,
      'new_status', v_new_status
    )
  );

  RETURN public.get_gym_overview(p_gym_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_status(
  p_gym_id uuid,
  p_status text,
  p_actor text DEFAULT 'telegram_admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_lic public.licenses%ROWTYPE;
BEGIN
  IF p_status NOT IN ('active', 'frozen', 'suspended', 'expired') THEN
    RAISE EXCEPTION 'Invalid status: %', p_status;
  END IF;

  SELECT * INTO v_lic FROM public.licenses WHERE gym_id = p_gym_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'License not found for gym %', p_gym_id;
  END IF;

  IF p_status = 'frozen' THEN
    RETURN public.admin_freeze_license(p_gym_id, p_actor);
  END IF;

  IF v_lic.status = 'frozen' AND p_status = 'active' THEN
    RETURN public.admin_unfreeze_license(p_gym_id, p_actor);
  END IF;

  UPDATE public.licenses
  SET
    status = p_status,
    frozen_at = CASE WHEN p_status <> 'frozen' THEN NULL ELSE frozen_at END,
    updated_at = now()
  WHERE id = v_lic.id;

  INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
  VALUES (
    p_gym_id,
    'status_changed',
    COALESCE(p_actor, 'telegram_admin'),
    jsonb_build_object('previous_status', v_lic.status, 'new_status', p_status)
  );

  RETURN public.get_gym_overview(p_gym_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_unlink_session(
  p_gym_id uuid,
  p_actor text DEFAULT 'telegram_admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_unlinked_count integer := 0;
BEGIN
  UPDATE public.sessions
  SET is_active = false
  WHERE gym_id = p_gym_id AND is_active = true;

  GET DIAGNOSTICS v_unlinked_count = ROW_COUNT;

  INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
  VALUES (
    p_gym_id,
    'session_unlinked',
    COALESCE(p_actor, 'telegram_admin'),
    jsonb_build_object('deactivated_sessions', v_unlinked_count)
  );

  RETURN jsonb_build_object(
    'deactivated_sessions', v_unlinked_count,
    'overview', public.get_gym_overview(p_gym_id)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_reset_transfers(
  p_gym_id uuid,
  p_actor text DEFAULT 'telegram_admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_lic public.licenses%ROWTYPE;
BEGIN
  SELECT * INTO v_lic FROM public.licenses WHERE gym_id = p_gym_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'License not found for gym %', p_gym_id;
  END IF;

  UPDATE public.licenses
  SET
    transfers_used_count = 0,
    transfer_window_start = NULL,
    updated_at = now()
  WHERE id = v_lic.id;

  INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
  VALUES (
    p_gym_id,
    'transfers_reset',
    COALESCE(p_actor, 'telegram_admin'),
    jsonb_build_object('previous_used', v_lic.transfers_used_count)
  );

  RETURN public.get_gym_overview(p_gym_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_now timestamptz := now();
  v_res jsonb;
BEGIN
  WITH gym_state AS (
    SELECT
      g.id AS gym_id,
      (g.telegram_chat_id IS NOT NULL AND btrim(g.telegram_chat_id) <> '') AS is_tg_linked,
      l.status,
      l.subscription_ends_at,
      l.grace_period_days,
      public.effective_license_status(l.status, l.subscription_ends_at, l.grace_period_days, v_now) AS eff_status,
      s.id AS active_session_id,
      s.last_heartbeat_at
    FROM public.gyms g
    LEFT JOIN public.licenses l ON l.gym_id = g.id
    LEFT JOIN public.sessions s ON s.gym_id = g.id AND s.is_active = true
  )
  SELECT jsonb_build_object(
    'total_gyms', COUNT(*),
    'active_count', COUNT(*) FILTER (WHERE eff_status = 'active'),
    'grace_count', COUNT(*) FILTER (
      WHERE eff_status = 'active' AND subscription_ends_at < v_now
    ),
    'expiring_soon_count', COUNT(*) FILTER (
      WHERE eff_status = 'active'
        AND subscription_ends_at >= v_now
        AND subscription_ends_at <= v_now + interval '5 days'
    ),
    'frozen_count', COUNT(*) FILTER (WHERE eff_status = 'frozen'),
    'suspended_count', COUNT(*) FILTER (WHERE eff_status = 'suspended'),
    'expired_count', COUNT(*) FILTER (WHERE eff_status = 'expired'),
    'active_sessions_count', COUNT(*) FILTER (WHERE active_session_id IS NOT NULL),
    'telegram_linked_count', COUNT(*) FILTER (WHERE is_tg_linked),
    'telegram_unlinked_count', COUNT(*) FILTER (WHERE NOT is_tg_linked),
    'silent_offline_10d_count', COUNT(*) FILTER (
      WHERE eff_status = 'active'
        AND active_session_id IS NOT NULL
        AND last_heartbeat_at < v_now - interval '10 days'
    ),
    'server_utc', v_now
  )
  INTO v_res
  FROM gym_state;

  RETURN v_res;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_search_gyms(
  p_query text DEFAULT '',
  p_limit integer DEFAULT 10,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_q text := btrim(COALESCE(p_query, ''));
  v_lim integer := GREATEST(1, LEAST(COALESCE(p_limit, 10), 50));
  v_off integer := GREATEST(0, COALESCE(p_offset, 0));
  v_total integer;
  v_items jsonb;
BEGIN
  WITH matched AS (
    SELECT g.id
    FROM public.gyms g
    LEFT JOIN auth.users u ON u.id = g.auth_user_id
    WHERE v_q = ''
       OR g.name ILIKE '%' || v_q || '%'
       OR g.owner_name ILIKE '%' || v_q || '%'
       OR g.phone ILIKE '%' || v_q || '%'
       OR COALESCE(u.email, '') ILIKE '%' || v_q || '%'
       OR g.id::text ILIKE '%' || v_q || '%'
    ORDER BY g.created_at DESC
  ),
  paged AS (
    SELECT id FROM matched LIMIT v_lim OFFSET v_off
  )
  SELECT
    (SELECT COUNT(*) FROM matched),
    COALESCE((SELECT jsonb_agg(public.get_gym_overview(p.id)) FROM paged p), '[]'::jsonb)
  INTO v_total, v_items;

  RETURN jsonb_build_object(
    'total_count', v_total,
    'limit', v_lim,
    'offset', v_off,
    'items', v_items
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_broadcast_targets(p_filter text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_filter text := COALESCE(NULLIF(btrim(p_filter), ''), 'all');
  v_now timestamptz := now();
  v_total integer;
  v_linked integer;
  v_targets jsonb;
BEGIN
  IF v_filter NOT IN ('all', 'active', 'expiring_soon', 'frozen', 'suspended') THEN
    RAISE EXCEPTION 'Invalid broadcast filter: %', v_filter;
  END IF;

  WITH filtered AS (
    SELECT
      g.id AS gym_id,
      g.name AS gym_name,
      NULLIF(btrim(g.telegram_chat_id), '') AS telegram_chat_id
    FROM public.gyms g
    JOIN public.licenses l ON l.gym_id = g.id
    WHERE CASE v_filter
      WHEN 'all' THEN true
      WHEN 'active' THEN
        public.effective_license_status(l.status, l.subscription_ends_at, l.grace_period_days, v_now) = 'active'
      WHEN 'expiring_soon' THEN
        public.effective_license_status(l.status, l.subscription_ends_at, l.grace_period_days, v_now) = 'active'
        AND l.subscription_ends_at <= v_now + interval '5 days'
      WHEN 'frozen' THEN
        public.effective_license_status(l.status, l.subscription_ends_at, l.grace_period_days, v_now) = 'frozen'
      WHEN 'suspended' THEN
        public.effective_license_status(l.status, l.subscription_ends_at, l.grace_period_days, v_now) = 'suspended'
      ELSE false
    END
  )
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE telegram_chat_id IS NOT NULL),
    COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'gym_id', gym_id,
          'gym_name', gym_name,
          'telegram_chat_id', telegram_chat_id
        ) ORDER BY gym_name ASC
      ) FILTER (WHERE telegram_chat_id IS NOT NULL),
      '[]'::jsonb
    )
  INTO v_total, v_linked, v_targets
  FROM filtered;

  RETURN jsonb_build_object(
    'filter', v_filter,
    'total_matching', v_total,
    'linked_count', v_linked,
    'unlinked_count', GREATEST(0, v_total - v_linked),
    'targets', v_targets
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Atomic Client Activation & Transfer RPC
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.client_activate_session(
  p_auth_user_id uuid,
  p_installation_id uuid,
  p_device_label text DEFAULT '',
  p_app_version text DEFAULT '',
  p_confirm_transfer boolean DEFAULT false,
  p_telegram_chat_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_gym public.gyms%ROWTYPE;
  v_lic public.licenses%ROWTYPE;
  v_active_session public.sessions%ROWTYPE;
  v_new_session public.sessions%ROWTYPE;
  v_now timestamptz := now();
  v_effective_used integer;
  v_window_start timestamptz;
  v_remaining integer;
  v_transferred boolean := false;
  v_prev_device text := '';
BEGIN
  SELECT * INTO v_gym FROM public.gyms WHERE auth_user_id = p_auth_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'GYM_NOT_FOUND');
  END IF;

  SELECT * INTO v_lic FROM public.licenses WHERE gym_id = v_gym.id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'LICENSE_NOT_FOUND');
  END IF;

  -- Recompute rolling 30-day transfer quota window
  IF v_lic.transfer_window_start IS NULL OR v_lic.transfer_window_start <= v_now - interval '30 days' THEN
    v_effective_used := 0;
    v_window_start := NULL;
  ELSE
    v_effective_used := v_lic.transfers_used_count;
    v_window_start := v_lic.transfer_window_start;
  END IF;

  v_remaining := GREATEST(0, v_lic.max_transfers_per_month - v_effective_used);

  SELECT * INTO v_active_session
  FROM public.sessions
  WHERE gym_id = v_gym.id AND is_active = true
  FOR UPDATE;

  IF FOUND AND v_active_session.installation_id <> p_installation_id THEN
    IF NOT COALESCE(p_confirm_transfer, false) THEN
      RETURN jsonb_build_object(
        'ok', false,
        'code', 'TRANSFER_REQUIRED',
        'gym_id', v_gym.id,
        'gym_name', v_gym.name,
        'active_device_label', v_active_session.device_label,
        'last_heartbeat_at', v_active_session.last_heartbeat_at,
        'transfers_used', v_effective_used,
        'max_transfers', v_lic.max_transfers_per_month,
        'remaining_transfers', v_remaining
      );
    END IF;

    IF v_remaining <= 0 THEN
      INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
      VALUES (
        v_gym.id,
        'transfer_limit_reached',
        'client_device',
        jsonb_build_object(
          'requested_installation_id', p_installation_id,
          'active_installation_id', v_active_session.installation_id,
          'transfers_used', v_effective_used,
          'max_transfers', v_lic.max_transfers_per_month
        )
      );

      RETURN jsonb_build_object(
        'ok', false,
        'code', 'TRANSFER_LIMIT_REACHED',
        'gym_id', v_gym.id,
        'gym_name', v_gym.name,
        'transfers_used', v_effective_used,
        'max_transfers', v_lic.max_transfers_per_month,
        'remaining_transfers', 0
      );
    END IF;

    v_transferred := true;
    v_prev_device := v_active_session.device_label;

    UPDATE public.sessions SET is_active = false WHERE id = v_active_session.id;

    INSERT INTO public.sessions (
      gym_id, installation_id, device_label, is_active, last_heartbeat_at, last_app_version, created_at
    )
    VALUES (
      v_gym.id,
      p_installation_id,
      COALESCE(p_device_label, ''),
      true,
      v_now,
      COALESCE(p_app_version, ''),
      v_now
    )
    RETURNING * INTO v_new_session;

    v_effective_used := v_effective_used + 1;
    v_window_start := COALESCE(v_window_start, v_now);
    v_remaining := GREATEST(0, v_lic.max_transfers_per_month - v_effective_used);

    UPDATE public.licenses
    SET
      transfers_used_count = v_effective_used,
      transfer_window_start = v_window_start,
      updated_at = v_now
    WHERE id = v_lic.id
    RETURNING * INTO v_lic;

    INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
    VALUES (
      v_gym.id,
      'device_transferred',
      'client_device',
      jsonb_build_object(
        'previous_session_id', v_active_session.id,
        'previous_installation_id', v_active_session.installation_id,
        'previous_device_label', v_prev_device,
        'new_session_id', v_new_session.id,
        'new_installation_id', v_new_session.installation_id,
        'new_device_label', v_new_session.device_label,
        'transfers_used', v_effective_used,
        'remaining_transfers', v_remaining
      )
    );
  ELSIF FOUND AND v_active_session.installation_id = p_installation_id THEN
    UPDATE public.sessions
    SET
      device_label = COALESCE(NULLIF(p_device_label, ''), device_label),
      last_heartbeat_at = v_now,
      last_app_version = COALESCE(NULLIF(p_app_version, ''), last_app_version)
    WHERE id = v_active_session.id
    RETURNING * INTO v_new_session;

    INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
    VALUES (
      v_gym.id,
      'session_reverified',
      'client_device',
      jsonb_build_object('session_id', v_new_session.id, 'installation_id', p_installation_id)
    );
  ELSE
    INSERT INTO public.sessions (
      gym_id, installation_id, device_label, is_active, last_heartbeat_at, last_app_version, created_at
    )
    VALUES (
      v_gym.id,
      p_installation_id,
      COALESCE(p_device_label, ''),
      true,
      v_now,
      COALESCE(p_app_version, ''),
      v_now
    )
    RETURNING * INTO v_new_session;

    INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
    VALUES (
      v_gym.id,
      'session_activated',
      'client_device',
      jsonb_build_object(
        'session_id', v_new_session.id,
        'installation_id', p_installation_id,
        'device_label', v_new_session.device_label
      )
    );
  END IF;

  IF p_telegram_chat_id IS NOT NULL AND btrim(p_telegram_chat_id) <> '' THEN
    UPDATE public.gyms
    SET
      telegram_chat_id = btrim(p_telegram_chat_id),
      telegram_linked_at = COALESCE(telegram_linked_at, v_now)
    WHERE id = v_gym.id
    RETURNING * INTO v_gym;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'transferred', v_transferred,
    'previous_device_label', v_prev_device,
    'remaining_transfers', v_remaining,
    'transfers_used', v_effective_used,
    'max_transfers', v_lic.max_transfers_per_month,
    'server_utc', v_now,
    'gym', jsonb_build_object(
      'id', v_gym.id,
      'name', v_gym.name,
      'owner_name', v_gym.owner_name,
      'telegram_chat_id', v_gym.telegram_chat_id
    ),
    'license', jsonb_build_object(
      'id', v_lic.id,
      'status', public.effective_license_status(v_lic.status, v_lic.subscription_ends_at, v_lic.grace_period_days, v_now),
      'plan_type', v_lic.plan_type,
      'subscription_ends_at', v_lic.subscription_ends_at,
      'grace_period_days', v_lic.grace_period_days
    ),
    'session', jsonb_build_object(
      'id', v_new_session.id,
      'installation_id', v_new_session.installation_id,
      'device_label', v_new_session.device_label
    )
  );
END;
$$;

-- Lock down RPC execution strictly to service_role
REVOKE ALL ON FUNCTION public.default_grace_days(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.default_duration_days(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.effective_license_status(text, timestamptz, integer, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_gym_overview(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_create_gym_license(uuid, text, text, text, text, integer, integer, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_extend_license(uuid, integer, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_set_grace_period(uuid, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_freeze_license(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_unfreeze_license(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_set_status(uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_unlink_session(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_reset_transfers(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_get_stats() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_search_gyms(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_get_broadcast_targets(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.client_activate_session(uuid, uuid, text, text, boolean, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.default_grace_days(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.default_duration_days(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.effective_license_status(text, timestamptz, integer, timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_gym_overview(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_create_gym_license(uuid, text, text, text, text, integer, integer, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_extend_license(uuid, integer, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_grace_period(uuid, integer, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_freeze_license(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_unfreeze_license(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_status(uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_unlink_session(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_reset_transfers(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_get_stats() TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_search_gyms(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_get_broadcast_targets(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.client_activate_session(uuid, uuid, text, text, boolean, text) TO service_role;
