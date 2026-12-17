-- =====================================================================
-- 004: Align use_cases with the project spec
--
-- * Column names from the spec: description -> problem,
--   created_by -> user_id. New columns ai_tool and hours_saved_per_week.
-- * Status values from the spec: Idea, Testing, In use, Rejected
--   (default Idea). Existing rows are mapped:
--   submitted -> Idea, in_review -> Testing, approved -> In use,
--   rejected -> Rejected.
-- * Access from the spec: employees read, create, edit and delete only
--   their own use cases; managers read, edit and delete all of them.
-- * The protect trigger is rewritten for the new names and values.
--
-- Run it once in the Supabase SQL editor. Safe to re-run.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Drop the protect trigger first: its function still refers to
--    created_by, which is renamed below. It is recreated in step 5.
-- ---------------------------------------------------------------------

drop trigger if exists use_cases_protect_fields on public.use_cases;


-- ---------------------------------------------------------------------
-- 2. Rename columns (only if they still have the old names)
-- ---------------------------------------------------------------------

do $$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'use_cases'
                and column_name = 'description') then
    alter table public.use_cases rename column description to problem;
  end if;

  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'use_cases'
                and column_name = 'created_by') then
    alter table public.use_cases rename column created_by to user_id;
  end if;
end;
$$;

alter index if exists public.use_cases_created_by_idx rename to use_cases_user_id_idx;


-- ---------------------------------------------------------------------
-- 3. problem is required. Old rows without a description get their
--    title as the problem text, so the NOT NULL constraint can apply.
-- ---------------------------------------------------------------------

update public.use_cases
   set problem = title
 where problem is null or length(trim(problem)) = 0;

alter table public.use_cases alter column problem set not null;

alter table public.use_cases drop constraint if exists use_cases_problem_check;
alter table public.use_cases
  add constraint use_cases_problem_check check (length(trim(problem)) > 0);


-- ---------------------------------------------------------------------
-- 4. New columns: ai_tool and hours_saved_per_week
-- ---------------------------------------------------------------------

alter table public.use_cases
  add column if not exists ai_tool text not null default 'Other';

alter table public.use_cases drop constraint if exists use_cases_ai_tool_check;
alter table public.use_cases
  add constraint use_cases_ai_tool_check
  check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other'));

alter table public.use_cases
  add column if not exists hours_saved_per_week numeric not null default 0;

alter table public.use_cases drop constraint if exists use_cases_hours_saved_per_week_check;
alter table public.use_cases
  add constraint use_cases_hours_saved_per_week_check
  check (hours_saved_per_week >= 0);

create index if not exists use_cases_ai_tool_idx on public.use_cases (ai_tool);


-- ---------------------------------------------------------------------
-- 5. Status values: Idea, Testing, In use, Rejected (default Idea)
-- ---------------------------------------------------------------------

alter table public.use_cases drop constraint if exists use_cases_status_check;

update public.use_cases
   set status = case status
                  when 'submitted' then 'Idea'
                  when 'in_review' then 'Testing'
                  when 'approved'  then 'In use'
                  when 'rejected'  then 'Rejected'
                  else status
                end
 where status in ('submitted', 'in_review', 'approved', 'rejected');

alter table public.use_cases alter column status set default 'Idea';

alter table public.use_cases
  add constraint use_cases_status_check
  check (status in ('Idea', 'Testing', 'In use', 'Rejected'));


-- ---------------------------------------------------------------------
-- 6. Protect trigger, rewritten for user_id and the new statuses.
--    Employees cannot set or change status or manager_comment, and
--    nobody can change user_id. Skipped when auth.uid() is null
--    (SQL editor), which is how the first manager is promoted.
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
      new.status := 'Idea';
      new.manager_comment := null;
    end if;
    return new;
  end if;

  -- UPDATE
  if new.user_id is distinct from old.user_id then
    raise exception 'user_id cannot be changed'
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

create trigger use_cases_protect_fields
  before insert or update on public.use_cases
  for each row execute function public.use_cases_protect_fields();


-- ---------------------------------------------------------------------
-- 7. RLS policies: own rows for employees, all rows for managers
-- ---------------------------------------------------------------------

-- Old policies from 001
drop policy if exists "use_cases: read for authenticated"              on public.use_cases;
drop policy if exists "use_cases: insert own"                          on public.use_cases;
drop policy if exists "use_cases: update own or by manager"            on public.use_cases;
drop policy if exists "use_cases: delete own submitted or by manager"  on public.use_cases;

-- New policies (dropped first so this file can be re-run)
drop policy if exists "use_cases: read own or by manager"   on public.use_cases;
drop policy if exists "use_cases: insert own"               on public.use_cases;
drop policy if exists "use_cases: update own or by manager" on public.use_cases;
drop policy if exists "use_cases: delete own or by manager" on public.use_cases;

create policy "use_cases: read own or by manager"
  on public.use_cases for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "use_cases: insert own"
  on public.use_cases for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "use_cases: update own or by manager"
  on public.use_cases for update
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()))
  with check (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "use_cases: delete own or by manager"
  on public.use_cases for delete
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));


-- ---------------------------------------------------------------------
-- 8. Let the Supabase API pick up the renamed columns right away
-- ---------------------------------------------------------------------

notify pgrst, 'reload schema';
