import { useProfile } from '../hooks/useProfile'
import { useDashboardData } from '../hooks/useDashboardData'

// Manager dashboard. Each card is a metric from src/lib/dashboardMetrics.js
// shown with StatCard or BreakdownCard. To add one, follow
// .claude/skills/new-dashboard-card/SKILL.md.
// Hiding the page from employees is a convenience: RLS only returns their
// own use cases anyway.
export default function DashboardPage() {
  const { profile, isManager } = useProfile()
  const { useCases, departments, loading, error } = useDashboardData()

  if (!profile || loading) return <p className="text-gray-600">Loading…</p>
  if (!isManager) return <p className="text-gray-600">Only managers can see this page.</p>
  if (error) return <p className="text-red-600">Could not load the dashboard: {error.message}</p>

  return (
    <div>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="mt-1 text-sm text-gray-600">
        Based on all {useCases.length} use cases.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {/* Cards go here. */}
      </div>
    </div>
  )
}
