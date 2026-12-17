import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './useAuth'

// Loads the logged-in user's own profile (role, department).
// The role is used only to show or hide controls: the database enforces it.
export function useProfile() {
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    if (!user) return
    supabase
      .from('profiles')
      .select('id, full_name, department_id, role')
      .eq('id', user.id)
      .single()
      .then(({ data }) => setProfile(data))
  }, [user])

  return { profile, isManager: profile?.role === 'manager' }
}
