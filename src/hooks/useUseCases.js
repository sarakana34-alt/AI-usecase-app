import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Loads all use cases, with the department name and the author's name.
// No filtering here: RLS in the database decides what the user may read.
export function useUseCases() {
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('use_cases')
      .select('id, title, status, created_at, departments(name), profiles(full_name)')
      .order('created_at', { ascending: false })

    setError(error)
    setUseCases(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { useCases, loading, error, reload: load }
}
