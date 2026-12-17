-- Ensure service_role has explicit privileges on all Stage 2 licensing tables
-- while keeping PUBLIC, anon, and authenticated strictly revoked.

REVOKE ALL ON TABLE public.gyms FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.licenses FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.sessions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.audit_logs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.admin_bot_state FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON TABLE public.gyms TO service_role;
GRANT ALL ON TABLE public.licenses TO service_role;
GRANT ALL ON TABLE public.sessions TO service_role;
GRANT ALL ON TABLE public.audit_logs TO service_role;
GRANT ALL ON TABLE public.admin_bot_state TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
