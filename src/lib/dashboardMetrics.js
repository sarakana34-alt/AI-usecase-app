// Dashboard numbers, computed from the rows loaded by useDashboardData().
// Every function takes (useCases, departments) and returns a number or a list
// of { label, value } rows. No React and no Supabase here.
// See .claude/skills/new-dashboard-card/SKILL.md before adding one.

import { AI_TOOLS, STATUSES } from './useCaseOptions'

// Hours saved only count when a use case is actually in use.
export const IN_USE = 'In use'

// Hours can be fractional (0.5); avoid floating-point noise like 1.2000000002.
export function roundHours(hours) {
  return Math.round(hours * 100) / 100
}

function sumHours(useCases) {
  return useCases.reduce((sum, uc) => sum + Number(uc.hours_saved_per_week), 0)
}

// Sum of hours_saved_per_week over use cases with status In use.
export function totalHoursInUse(useCases) {
  return roundHours(sumHours(useCases.filter((uc) => uc.status === IN_USE)))
}

// Number of use cases per status, every status listed, in the order of STATUSES.
export function countByStatus(useCases) {
  return STATUSES.map((status) => ({
    label: status,
    value: useCases.filter((uc) => uc.status === status).length,
  }))
}

// Sum of hours_saved_per_week over In use use cases, per department.
// Every department is listed, largest first.
export function hoursByDepartment(useCases, departments) {
  const inUse = useCases.filter((uc) => uc.status === IN_USE)
  return departments
    .map((d) => ({
      label: d.name,
      value: roundHours(sumHours(inUse.filter((uc) => uc.department_id === d.id))),
    }))
    .sort((a, b) => b.value - a.value)
}

// Number of use cases per AI tool, all statuses counted. Every tool is listed,
// largest first (ties keep the order of AI_TOOLS).
export function countByAiTool(useCases) {
  return AI_TOOLS.map((tool) => ({
    label: tool,
    value: useCases.filter((uc) => uc.ai_tool === tool).length,
  })).sort((a, b) => b.value - a.value)
}
