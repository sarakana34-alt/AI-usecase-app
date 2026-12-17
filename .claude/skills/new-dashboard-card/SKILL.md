---
name: new-dashboard-card
description: Add a number or breakdown to the manager dashboard (/dashboard) following this project's conventions. Use when asked to add a dashboard card, metric, stat, KPI, count, total or "X by Y" table to the dashboard.
---

# Add a dashboard card

The manager dashboard (`src/pages/DashboardPage.jsx`) shows numbers computed from the
use cases the logged-in manager can read. Every card is built the same way, so the
numbers stay consistent and easy to check against the data.

## How the dashboard is built

- **One query.** `useDashboardData()` (`src/hooks/useDashboardData.js`) loads all use
  cases once (`status`, `ai_tool`, `hours_saved_per_week`, `department_id`) plus the
  department list. Cards never query Supabase themselves.
- **Pure metric functions.** Each number is a function in `src/lib/dashboardMetrics.js`
  that takes `(useCases, departments)` and returns either a single number or a list of
  `{ label, value }` rows. No React, no Supabase in that file.
- **Two display components** in `src/components/dashboard/`:
  - `StatCard` – one big number: `<StatCard title="..." value={...} note="..." />`
  - `BreakdownCard` – a small table: `<BreakdownCard title="..." rows={[{ label, value }]} valueLabel="..." note="..." />`
- **Security is in the database.** RLS returns all use cases only to managers. The page
  hides itself from employees for convenience, not protection. Never add a filter that
  pretends to be security.

## Steps

1. **Pin down the definition.** Write one sentence: what is counted or summed, over
   which rows, and grouped by what. Check it against the spec in CLAUDE.md. Ask the
   user if it is ambiguous. Rules already decided:
   - Hours saved only count use cases with status `In use` (`IN_USE` constant).
   - Counts of use cases include every status unless the card says otherwise.
   - Breakdowns list every category, including those with 0, using the lists in
     `src/lib/useCaseOptions.js` (`STATUSES`, `AI_TOOLS`) or the department list.
2. **Add the metric function** to `src/lib/dashboardMetrics.js`. Name it after what it
   returns (`hoursByDepartment`, `countByStatus`). Add a one-line comment with the
   definition from step 1. Round hours with `roundHours()`. Sort breakdowns the way the
   card is read (largest first for "most used", fixed order for statuses).
3. **If the metric needs a column the hook does not load,** add it to the `select` in
   `useDashboardData()`. If it needs a column the database does not have, stop: that is a
   migration (`supabase/migrations/NNN_...sql`) with constraints and, if it is protected,
   a protect-trigger update. Do it first, in its own commit.
4. **Render the card** in `DashboardPage.jsx` inside the grid, with `StatCard` for one
   number or `BreakdownCard` for rows. The `note` says what is counted when it is not
   obvious (for example "Only use cases with status In use").
5. **Check the number by hand.** Write the SQL that should give the same result, for
   the user to run in the Supabase SQL editor, and include it in your reply.
   Example for total hours:
   ```sql
   select coalesce(sum(hours_saved_per_week), 0)
   from public.use_cases where status = 'In use';
   ```
6. **Update CLAUDE.md** if you added a convention, column or file.
7. **Commit** on the current `feature/*` branch with a message naming the card and its
   definition.

## Don't

- Don't query Supabase from a card or a metric function.
- Don't hard-code status, tool or department names: import them.
- Don't count hours from statuses other than `In use` without the user asking.
- Don't add a chart library for one card. Numbers and small tables are enough.
