-- Set 7-day default TTL on in-app admin messages and clamp any existing messages > 7 days.

ALTER TABLE public.admin_messages
  ALTER COLUMN expires_at SET DEFAULT (now() + interval '7 days');

UPDATE public.admin_messages
SET expires_at = created_at + interval '7 days'
WHERE expires_at > created_at + interval '7 days';
