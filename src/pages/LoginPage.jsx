import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import AuthCard, { buttonClass, inputClass } from '../components/AuthCard'

// Demo manager account, shown on the login page so the grader can test the
// manager role. This is a dedicated demo account, not a real person's login.
// TODO before merging: replace with the real demo manager's email and password.
const DEMO_MANAGER = {
  email: 'REPLACE_WITH_DEMO_MANAGER_EMAIL',
  password: 'REPLACE_WITH_DEMO_MANAGER_PASSWORD',
}

export default function LoginPage() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = location.state?.from?.pathname || '/'

  if (session) return <Navigate to={redirectTo} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    setSubmitting(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate(redirectTo, { replace: true })
  }

  return (
    <AuthCard
      title="Log in"
      footer={
        <>
          No account yet?{' '}
          <Link to="/signup" className="text-blue-600 hover:underline">
            Sign up
          </Link>
        </>
      }
    >
      <div className="mb-4 rounded border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
        <p className="font-medium">Demo manager account</p>
        <p className="mt-1">
          Email: <span className="font-mono">{DEMO_MANAGER.email}</span>
        </p>
        <p>
          Password: <span className="font-mono">{DEMO_MANAGER.password}</span>
        </p>
        <p className="mt-2 text-blue-800">To test as an employee, sign up for your own account.</p>
      </div>
      {location.state?.signedUp && (
        <p className="mb-4 rounded bg-green-50 p-3 text-sm text-green-700">
          Account created. Check your email to confirm it, then log in.
        </p>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm font-medium">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={submitting} className={buttonClass}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthCard>
  )
}
