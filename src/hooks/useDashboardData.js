import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Loads everything the dashboard needs in one go: the use cases the user can
// read (RLS: managers get all) and the department list. Cards compute their
// numbers from this with the functions in src/lib/dashboardMetrics.js.
export function useDashboardData() {
  const [useCases, setUseCases] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      const [uc, deps] = await Promise.all([
        supabase.from('use_cases').select('id, status, ai_tool, hours_saved_per_week, department_id'),
        supabase.from('departments').select('id, name').order('name'),
      ])
      setError(uc.error || deps.error)
      setUseCases(uc.data ?? [])
      setDepartments(deps.data ?? [])
      setLoading(false)
    }
    load()
  }, [])

  return { useCases, departments, loading, error }
}
