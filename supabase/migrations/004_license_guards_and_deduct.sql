-- Migration 004: Strict suspended/frozen guards on extend & new deduct_days RPC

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
BEGIN
  IF p_days IS NULL OR p_days <= 0 THEN
    RAISE EXCEPTION 'Extension days must be greater than zero';
  END IF;

  SELECT * INTO v_lic FROM public.licenses WHERE gym_id = p_gym_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'License not found for gym %', p_gym_id;
  END IF;

  IF v_lic.status = 'suspended' THEN
    RAISE EXCEPTION 'Cannot extend a suspended gym. Unsuspend it first.';
  END IF;
  IF v_lic.status = 'frozen' THEN
    RAISE EXCEPTION 'Cannot extend a frozen gym. Unfreeze it first.';
  END IF;

  v_new_plan := COALESCE(NULLIF(btrim(p_plan_type), ''), v_lic.plan_type);
  IF v_new_plan NOT IN ('monthly', 'quarterly', 'yearly', 'custom') THEN
    RAISE EXCEPTION 'Invalid plan_type: %', v_new_plan;
  END IF;

  -- Accumulate if still active in future; reset base to now() if expired
  v_base := CASE
    WHEN v_lic.subscription_ends_at IS NOT NULL AND v_lic.subscription_ends_at > v_now
      THEN v_lic.subscription_ends_at
    ELSE v_now
  END;
  v_new_end := v_base + make_interval(days => p_days);

  UPDATE public.licenses
  SET
    subscription_ends_at = v_new_end,
    plan_type = v_new_plan,
    status = 'active',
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
      'plan_type', v_new_plan,
      'previous_status', v_lic.status,
      'new_status', 'active'
    )
  );

  RETURN public.get_gym_overview(p_gym_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_deduct_license_days(
  p_gym_id uuid,
  p_days integer,
  p_actor text DEFAULT 'web_admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_lic public.licenses%ROWTYPE;
  v_now timestamptz := now();
  v_new_end timestamptz;
  v_new_status text;
BEGIN
  IF p_days IS NULL OR p_days <= 0 THEN
    RAISE EXCEPTION 'Days to deduct must be a positive integer';
  END IF;

  SELECT * INTO v_lic FROM public.licenses WHERE gym_id = p_gym_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'License not found for gym %', p_gym_id;
  END IF;

  IF v_lic.status = 'suspended' THEN
    RAISE EXCEPTION 'Cannot deduct days from a suspended gym. Unsuspend it first.';
  END IF;
  IF v_lic.status = 'frozen' THEN
    RAISE EXCEPTION 'Cannot deduct days from a frozen gym. Unfreeze it first.';
  END IF;

  v_new_end := v_lic.subscription_ends_at - make_interval(days => p_days);
  v_new_status := CASE WHEN v_new_end <= v_now THEN 'expired' ELSE 'active' END;

  UPDATE public.licenses
  SET
    subscription_ends_at = v_new_end,
    status = v_new_status,
    updated_at = v_now
  WHERE id = v_lic.id;

  INSERT INTO public.audit_logs (gym_id, event_type, actor, metadata)
  VALUES (
    p_gym_id,
    'license_days_deducted',
    COALESCE(p_actor, 'web_admin'),
    jsonb_build_object(
      'days', p_days,
      'old_ends_at', v_lic.subscription_ends_at,
      'new_ends_at', v_new_end,
      'previous_status', v_lic.status,
      'new_status', v_new_status
    )
  );

  RETURN public.get_gym_overview(p_gym_id);
END;
$$;
