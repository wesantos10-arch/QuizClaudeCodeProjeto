-- This project does not auto-grant table privileges, so the service role
-- (used only by server Route Handlers) needs explicit grants. anon/authenticated stay revoked.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.quiz_sessions, public.session_answers to service_role;
