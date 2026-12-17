import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Loads use cases, newest first, with the department name and the author's name.
// RLS in the database decides what the user may read (employees get only
// their own, managers get all). Pass userId to narrow the list to one
// author, e.g. "My use cases" for a manager. status and departmentId filter
// the list further. These are view filters, not security.
export function useUseCases({ userId, status, departmentId } = {}) {
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('use_cases')
      .select(
        'id, title, ai_tool, hours_saved_per_week, status, created_at, departments(name), profiles(full_name)'
      )
      .order('created_at', { ascending: false })
    if (userId) query = query.eq('user_id', userId)
    if (status) query = query.eq('status', status)
    if (departmentId) query = query.eq('department_id', departmentId)

    const { data, error } = await query
    setError(error)
    setUseCases(data ?? [])
    setLoading(false)
  }, [userId, status, departmentId])

  useEffect(() => {
    load()
  }, [load])

  return { useCases, loading, error, reload: load }
}
