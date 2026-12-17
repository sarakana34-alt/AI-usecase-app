-- =====================================================================
-- 003: Table privileges for logged-in users
--
-- Postgres checks table privileges (GRANT) before Row Level Security.
-- This project does not grant table access to the API roles
-- automatically, so without these grants every request fails with
-- "permission denied for table ...", even where an RLS policy allows it.
--
-- authenticated gets exactly the operations that have an RLS policy in
-- 001_init.sql. RLS and the protect triggers still decide which rows and
-- columns each user may touch. anon gets nothing: logged-out users only
-- reach list_departments_for_signup() (migration 002).
-- Safe to re-run.
-- =====================================================================

revoke all on table public.departments from anon;
revoke all on table public.profiles    from anon;
revoke all on table public.use_cases   from anon;

-- departments: read for all; insert/update/delete limited to managers by RLS
grant select, insert, update, delete on table public.departments to authenticated;

-- profiles: read for all; update own row or by manager (RLS).
-- No insert (the sign-up trigger creates profiles) and no delete.
grant select, update on table public.profiles to authenticated;

-- use_cases: read for all; insert own, update own or by manager,
-- delete own while submitted or by manager (RLS)
grant select, insert, update, delete on table public.use_cases to authenticated;
