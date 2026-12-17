// Dashboard numbers, computed from the rows loaded by useDashboardData().
// Every function takes (useCases, departments) and returns a number or a list
// of { label, value } rows. No React and no Supabase here.
// See .claude/skills/new-dashboard-card/SKILL.md before adding one.

// Hours saved only count when a use case is actually in use.
export const IN_USE = 'In use'

// Hours can be fractional (0.5); avoid floating-point noise like 1.2000000002.
export function roundHours(hours) {
  return Math.round(hours * 100) / 100
}
