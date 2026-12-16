-- =====================================================================
-- 002: Department list for the sign-up form
--
-- The sign-up form runs before the user is logged in, but the
-- departments table is readable only by authenticated users (RLS).
-- Instead of opening the table to anon, this function exposes just
-- id and name. Nothing else about the database is visible to anon.
-- Safe to re-run.
-- =====================================================================

create or replace function public.list_departments_for_signup()
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.name
    from public.departments d
   order by d.name;
$$;

revoke all on function public.list_departments_for_signup() from public;
grant execute on function public.list_departments_for_signup() to anon, authenticated;
