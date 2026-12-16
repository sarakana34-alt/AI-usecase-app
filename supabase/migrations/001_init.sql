-- =====================================================================
-- AI Use-Case Tracker: initial schema
-- Tables, helper functions, triggers, RLS policies and department seed.
-- Safe to re-run: tables/indexes use IF NOT EXISTS, triggers and policies
-- are dropped and recreated. (Existing tables are NOT altered.)
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------

create table if not exists public.departments (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  created_at  timestamptz not null default now()
);

create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  full_name      text,
  email          text,
  department_id  uuid references public.departments (id) on delete set null,
  role           text not null default 'employee'
                 check (role in ('employee', 'manager')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.use_cases (
  id               uuid primary key default gen_random_uuid(),
  title            text not null check (length(trim(title)) > 0),
  description      text,
  department_id    uuid not null references public.departments (id),
  created_by       uuid not null default auth.uid()
                   references public.profiles (id) on delete cascade,
  status           text not null default 'submitted'
                   check (status in ('submitted', 'in_review', 'approved', 'rejected')),
  manager_comment  text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists use_cases_created_by_idx    on public.use_cases (created_by);
create index if not exists use_cases_department_id_idx on public.use_cases (department_id);
create index if not exists use_cases_status_idx        on public.use_cases (status);
create index if not exists profiles_department_id_idx  on public.profiles (department_id);


-- ---------------------------------------------------------------------
-- 2. Helper: is_manager()
-- SECURITY DEFINER so it can read profiles without re-entering the
-- profiles RLS policies (which themselves call this function).
-- Takes no arguments: it only ever answers about the current caller.
-- ---------------------------------------------------------------------

create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'manager'
  );
$$;

revoke execute on function public.is_manager() from public, anon;
grant  execute on function public.is_manager() to authenticated;


-- ---------------------------------------------------------------------
-- 3. updated_at trigger
-- ---------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists use_cases_set_updated_at on public.use_cases;
create trigger use_cases_set_updated_at
  before update on public.use_cases
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- 4. Sign-up trigger: create a profile for every new auth user.
-- role is NEVER read from user metadata (the user controls it);
-- the column default 'employee' always applies.
-- ---------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_department_id uuid;
begin
  -- Optional department from sign-up metadata. A missing, malformed or
  -- unknown id falls back to NULL instead of breaking the sign-up.
  begin
    select d.id
      into v_department_id
      from public.departments d
     where d.id = (new.raw_user_meta_data ->> 'department_id')::uuid;
  exception when others then
    v_department_id := null;
  end;

  insert into public.profiles (id, email, full_name, department_id)
  values (
    new.id,
    new.email,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    v_department_id
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- SECURITY DEFINER function in an exposed schema: only the trigger should
-- ever run it, never anon/authenticated callers through the REST API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- 5. Protected columns
-- Employees may not set or change use_cases.status / manager_comment
-- or profiles.role. Checks are skipped when auth.uid() is null, i.e.
-- in the SQL editor / migrations (postgres role, not an app user),
-- which is how the first manager is promoted.
-- ---------------------------------------------------------------------

create or replace function public.use_cases_protect_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if not public.is_manager() then
      new.status := 'submitted';
      new.manager_comment := null;
    end if;
    return new;
  end if;

  -- UPDATE
  if new.created_by is distinct from old.created_by then
    raise exception 'created_by cannot be changed'
      using errcode = '42501';
  end if;

  if not public.is_manager()
     and (new.status is distinct from old.status
          or new.manager_comment is distinct from old.manager_comment) then
    raise exception 'Only managers can change status or manager_comment'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists use_cases_protect_fields on public.use_cases;
create trigger use_cases_protect_fields
  before insert or update on public.use_cases
  for each row execute function public.use_cases_protect_fields();


create or replace function public.profiles_protect_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'Profile id cannot be changed'
      using errcode = '42501';
  end if;

  if new.role is distinct from old.role and not public.is_manager() then
    raise exception 'Only managers can change roles'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.profiles_protect_role();


-- ---------------------------------------------------------------------
-- 6. Row Level Security
-- anon gets no policies: logged-out users see nothing.
-- ---------------------------------------------------------------------

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- departments: everyone logged in reads; managers maintain
drop policy if exists "departments: read for authenticated" on public.departments;
create policy "departments: read for authenticated"
  on public.departments for select
  to authenticated
  using (true);

drop policy if exists "departments: insert by managers" on public.departments;
create policy "departments: insert by managers"
  on public.departments for insert
  to authenticated
  with check ((select public.is_manager()));

drop policy if exists "departments: update by managers" on public.departments;
create policy "departments: update by managers"
  on public.departments for update
  to authenticated
  using ((select public.is_manager()))
  with check ((select public.is_manager()));

drop policy if exists "departments: delete by managers" on public.departments;
create policy "departments: delete by managers"
  on public.departments for delete
  to authenticated
  using ((select public.is_manager()));

-- profiles: everyone logged in reads; own row or manager updates.
-- No insert policy (sign-up trigger inserts), no delete policy.
drop policy if exists "profiles: read for authenticated" on public.profiles;
create policy "profiles: read for authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles: update own or by manager" on public.profiles;
create policy "profiles: update own or by manager"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()))
  with check (id = (select auth.uid()) or (select public.is_manager()));

-- use_cases: everyone logged in reads; owners edit their own; managers edit all
drop policy if exists "use_cases: read for authenticated" on public.use_cases;
create policy "use_cases: read for authenticated"
  on public.use_cases for select
  to authenticated
  using (true);

drop policy if exists "use_cases: insert own" on public.use_cases;
create policy "use_cases: insert own"
  on public.use_cases for insert
  to authenticated
  with check (created_by = (select auth.uid()));

drop policy if exists "use_cases: update own or by manager" on public.use_cases;
create policy "use_cases: update own or by manager"
  on public.use_cases for update
  to authenticated
  using (created_by = (select auth.uid()) or (select public.is_manager()))
  with check (created_by = (select auth.uid()) or (select public.is_manager()));

drop policy if exists "use_cases: delete own submitted or by manager" on public.use_cases;
create policy "use_cases: delete own submitted or by manager"
  on public.use_cases for delete
  to authenticated
  using (
    (created_by = (select auth.uid()) and status = 'submitted')
    or (select public.is_manager())
  );


-- ---------------------------------------------------------------------
-- 7. Seed: departments
-- ---------------------------------------------------------------------

insert into public.departments (name) values
  ('Sales'),
  ('Marketing'),
  ('Finance'),
  ('HR'),
  ('IT')
on conflict (name) do nothing;
