# AI Use-Case Tracker

A web app for collecting and tracking AI use cases across company departments.

## Project status

**Complete and submitted (December 2026).** Every required feature from the course spec is built, merged into `main` and deployed on Netlify. The full evaluation checklist passed on the live site.

- **Done:** auth (sign-up, login, logout, protected routes), My use cases (list, create, edit, delete), manager review (all use cases, author names, filters, status and comment), and the dashboard (hours saved "In use", use cases per status, hours by department, most used AI tools).
- **Also done:** RLS and protect triggers (migrations 001–004), 12 sample use cases (migration 005), the GitHub footer link, the demo manager box on the login page, and the `new-dashboard-card` skill.
- **Demo manager:** `manager@demo.com`. It was created through sign-up and promoted in the SQL editor. Don't change its password or delete the sample data, because graders use both.
- **Before grading:** keep the Supabase project active (free projects pause after about a week without activity).
- **Not built:** the optional stretch goals (Edge Function auto-categorization, screenshot attachments).

## Stack

- **Vite** – dev server and build tool
- **React** – UI
- **Tailwind CSS** – styling
- **supabase-js** – auth and database access (Supabase Postgres)

## Commands

```bash
npm install      # install dependencies
npm run dev      # start the local dev server
npm run build    # production build into dist/
```

## Environment

The frontend uses only these two variables, set in `.env` (copy from `.env.example`):

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

- `.env` is gitignored and never committed.
- `.env.example` lists every variable the app needs, with empty values. Update it whenever a variable is added or removed.

## Deployment

- Hosted on **Netlify**, deployed from `main`. Build command `npm run build`, publish directory `dist`.
- The two `VITE_` variables are set in Netlify's environment variables. Vite reads them at build time, so redeploy after changing them.
- `public/_redirects` (`/* /index.html 200`) makes client-side routes such as `/login` work on refresh.
- In Supabase, Authentication → URL Configuration: the Site URL is the Netlify URL, and `http://localhost:5173` is in the Redirect URLs.

## Folder structure

```
.
├── CLAUDE.md
├── .claude/
│   └── skills/
│       └── new-dashboard-card/SKILL.md  # how to add a dashboard number
├── .env.example
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── public/
│   └── _redirects         # Netlify SPA fallback
├── supabase/
│   └── migrations/        # SQL: tables, RLS policies, triggers, functions
└── src/
    ├── main.jsx           # app entry point
    ├── App.jsx            # routes and layout
    ├── index.css          # Tailwind directives
    ├── lib/
    │   ├── supabase.js    # the single supabase client (reads VITE_ env vars)
    │   ├── useCaseOptions.js  # STATUSES and AI_TOOLS, matching the DB check constraints
    │   └── dashboardMetrics.js  # pure functions computing each dashboard number
    ├── hooks/             # data and auth hooks (useAuth, useUseCases, useDashboardData, ...)
    ├── components/        # reusable UI components (ProtectedRoute, Layout, Footer, ...)
    │   └── dashboard/     # StatCard, BreakdownCard
    └── pages/             # route-level screens (LoginPage, SignupPage, HomePage, ...)
```

## Routing and auth

- `react-router-dom`. `/login` and `/signup` are public. Every other route sits inside `<ProtectedRoute>`, which redirects to `/login` when there is no session.
- `useAuth()` (from `src/hooks/useAuth.jsx`, provided by `<AuthProvider>` in `App.jsx`) gives `session`, `user`, `loading` and `signOut`.
- Sign-up sends only `full_name` and `department_id` as metadata. Never send `role`.
- Pages: `/` My use cases (always only the user's own), `/use-cases/new`, `/use-cases/:id` (detail, edit, delete, manager review box), `/review` (managers: all use cases, filters by status and department), `/dashboard` (managers: totals and breakdowns).
- Dashboard numbers: add them with the `new-dashboard-card` skill. Hours saved count only use cases with status `In use`.
- Every page (logged in or not) shows `<Footer>`, which links to the GitHub repository.
- The login page shows the demo manager's email and password (`DEMO_MANAGER` in `LoginPage.jsx`) so the grader can test the manager role. It is a dedicated demo account.
- `useProfile()` gives `profile` and `isManager`. Use it only to show or hide UI; the database enforces roles.

## Database tables

Defined in `supabase/migrations/001_init.sql` (later changes in `002_...` onward). Table and column names follow the course spec: do not rename them.

| Table         | Key columns                                                                                              |
|---------------|----------------------------------------------------------------------------------------------------------|
| `departments` | `id`, `name` (unique). Seeded: Sales, Marketing, Finance, HR, IT                                          |
| `profiles`    | `id` (= `auth.users.id`), `full_name`, `email`, `department_id`, `role` (`employee` \| `manager`), timestamps |
| `use_cases`   | `id`, `user_id` (author), `title`, `problem`, `ai_tool`, `department_id`, `hours_saved_per_week`, `status`, `manager_comment`, timestamps |

- `status` is one of `Idea`, `Testing`, `In use`, `Rejected` (stored exactly like that). New use cases always start as `Idea`.
- `ai_tool` is one of `ChatGPT`, `Claude`, `Copilot`, `Gemini`, `Other`.
- `hours_saved_per_week` is numeric, 0 or more. `title` and `problem` are required.
- These lists live in `src/lib/useCaseOptions.js` and in check constraints (migration 004). Change both together.

**Roles and access**
- All logged-in users can read departments and profiles. Logged-out users (`anon`) see nothing.
- Employees read, create, edit and delete **only their own** use cases.
- Managers read, edit and delete all use cases, set `status` and `manager_comment`, change roles, and manage departments.

**Database helpers**
- `public.is_manager()`: security definer. Use it in policies as `(select public.is_manager())`.
- Table grants (migration 003): `authenticated` has select/insert/update/delete on `departments` and `use_cases`, and select/update on `profiles`. `anon` has no table access.
- `public.list_departments_for_signup()` (migration 002): security definer, callable by `anon`. Returns only department `id` and `name` for the sign-up form. This is the only thing logged-out users can read.
- `handle_new_user` trigger: creates a profile on sign-up. It reads `full_name` and `department_id` from the sign-up metadata and **never** reads `role`.
- `set_updated_at` trigger on `profiles` and `use_cases`.
- Protect triggers (`use_cases_protect_fields`, `profiles_protect_role`): only managers can change `status`, `manager_comment` or `role`, and nobody can change `use_cases.user_id`. The current version of `use_cases_protect_fields` is in migration 004.
- Sample data (migration 005): 12 use cases across all departments, authored by the first manager. Run it in the SQL editor after the demo manager exists. Safe to re-run.
- The first manager is promoted by hand in the SQL editor: `update public.profiles set role = 'manager' where email = '...';`. The protect triggers allow this because `auth.uid()` is null there.

All schema changes go in `supabase/migrations/` as new, numbered SQL files (`002_...sql`). Never change the schema only through the dashboard.

## Rules

### Security
- **Never use or mention the `service_role` key.** It must not appear in code, config, `.env.example`, docs or commit messages. The frontend uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` only.
- **Security is enforced in the database**, with Row Level Security policies and triggers. Every table has RLS enabled. Hiding a button or route in the UI is a convenience, never the protection: assume anyone can call the API directly with the anon key.
- Rules such as who can edit a use case, who can change a role, or which fields are read-only are written as RLS policies or triggers in a migration.
- Protected columns (`status`, `manager_comment`, `role`) are enforced by BEFORE triggers, not column privileges. A new protected column gets added to the relevant protect trigger.
- Table access is never granted automatically (migration 003). Every new table needs, in its migration, explicit `grant ... to authenticated` for exactly the operations it has RLS policies for. Grant nothing to `anon`. Without the grant, requests fail with "permission denied for table".

### Git workflow
- Work on `feature/*` branches (for example `feature/use-case-form`). Never commit directly to `main`.
- Commit often, with descriptive messages that say what changed and why.
- Never commit `.env` or any file containing secrets.

### Keeping this file current
- Update CLAUDE.md whenever the project changes: new folders, tables, commands, environment variables or rules.
