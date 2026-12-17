-- =====================================================================
-- Sample use cases, so the dashboard shows real numbers.
-- 12 use cases across all 5 departments, with every status and AI tool.
--
-- Run in the Supabase SQL editor AFTER the demo manager exists and has
-- role 'manager'. The rows are authored by the first manager. Statuses
-- other than Idea can be set here because the protect trigger is skipped
-- when auth.uid() is null (SQL editor).
--
-- Safe to re-run: a row is skipped when a use case with the same title
-- already exists.
-- =====================================================================

do $$
declare
  author uuid;
begin
  select id into author
    from public.profiles
   where role = 'manager'
   order by created_at
   limit 1;

  if author is null then
    raise exception 'No manager profile found. Create the demo manager first.';
  end if;

  insert into public.use_cases
    (user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment)
  select author, s.title, s.problem, s.ai_tool, d.id, s.hours, s.status, s.comment
    from (values
      ('Draft follow-up emails after sales calls',
       'Writing a personal follow-up email after every call took 10-15 minutes each.',
       'ChatGPT', 'Sales', 4.0, 'In use', 'Great result, roll out to the whole team.'),
      ('Summarize CRM notes before client meetings',
       'Reading months of CRM notes before a meeting was slow and details got missed.',
       'Copilot', 'Sales', 2.5, 'Testing', null),
      ('Generate first drafts of proposal documents',
       'Every proposal started from a blank page even though most sections repeat.',
       'Claude', 'Sales', 3.0, 'Idea', null),
      ('Write social media posts from blog articles',
       'Turning each blog article into posts for three channels took half a day.',
       'Claude', 'Marketing', 5.0, 'In use', 'Keep a human review before publishing.'),
      ('Generate image ideas for campaigns',
       'Brainstorming visual concepts for campaigns took long meetings.',
       'Gemini', 'Marketing', 1.5, 'Rejected', 'Results did not match our brand guidelines.'),
      ('Translate newsletters into German and French',
       'External translation added cost and a week of delay to every newsletter.',
       'ChatGPT', 'Marketing', 3.0, 'Testing', null),
      ('Explain spreadsheet formulas to new colleagues',
       'New team members needed a lot of help understanding legacy Excel models.',
       'Copilot', 'Finance', 2.0, 'In use', null),
      ('Summarize monthly expense reports',
       'Managers asked for short summaries of long monthly expense reports.',
       'Claude', 'Finance', 3.5, 'In use', 'Numbers must still be checked by hand.'),
      ('Write job descriptions',
       'Each new job description took about two hours to write and align.',
       'ChatGPT', 'HR', 2.0, 'In use', null),
      ('Answer common onboarding questions',
       'HR answered the same onboarding questions by email again and again.',
       'Other', 'HR', 4.0, 'Idea', null),
      ('Write and explain SQL queries',
       'Writing and debugging reporting queries took a lot of developer time.',
       'Claude', 'IT', 6.0, 'In use', 'Very useful, share the prompts with the team.'),
      ('Draft IT support ticket replies',
       'Many support tickets need the same kind of step-by-step answer.',
       'Gemini', 'IT', 2.5, 'Testing', null)
    ) as s(title, problem, ai_tool, department, hours, status, comment)
    join public.departments d on d.name = s.department
   where not exists (
     select 1 from public.use_cases uc where uc.title = s.title
   );
end;
$$;
