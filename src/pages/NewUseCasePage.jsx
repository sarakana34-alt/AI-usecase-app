import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { buttonClass, inputClass } from '../components/AuthCard'
import { AI_TOOLS } from '../lib/useCaseOptions'

// Form for submitting a new use case.
// status and manager_comment are never sent. The database fills in
// user_id (auth.uid()) and the protect trigger forces status 'Idea'.
export default function NewUseCasePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [departments, setDepartments] = useState([])
  const [title, setTitle] = useState('')
  const [problem, setProblem] = useState('')
  const [aiTool, setAiTool] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [hours, setHours] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    // Load the department list, and preselect the user's own department.
    async function load() {
      const [deps, profile] = await Promise.all([
        supabase.from('departments').select('id, name').order('name'),
        supabase.from('profiles').select('department_id').eq('id', user.id).single(),
      ])
      if (deps.error) {
        setError('Could not load departments: ' + deps.error.message)
        return
      }
      setDepartments(deps.data ?? [])
      if (profile.data?.department_id) setDepartmentId(profile.data.department_id)
    }
    load()
  }, [user.id])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    const { error } = await supabase.from('use_cases').insert({
      title: title.trim(),
      problem: problem.trim(),
      ai_tool: aiTool,
      department_id: departmentId,
      hours_saved_per_week: Number(hours),
    })

    setSubmitting(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <div className="max-w-xl">
      <Link to="/" className="text-sm text-blue-600 hover:underline">
        ← Back to my use cases
      </Link>
      <h1 className="mt-4 text-2xl font-bold">New use case</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded border bg-white p-6">
        <label className="block text-sm font-medium">
          Title
          <input
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Problem it solves
          <textarea
            required
            rows={6}
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            placeholder="What task does AI help with, and what problem does it solve?"
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium">
          AI tool used
          <select
            required
            value={aiTool}
            onChange={(e) => setAiTool(e.target.value)}
            className={inputClass}
          >
            <option value="" disabled>
              Choose a tool
            </option>
            {AI_TOOLS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Department
          <select
            required
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className={inputClass}
          >
            <option value="" disabled>
              Choose a department
            </option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Hours saved per week
          <input
            type="number"
            required
            min="0"
            step="0.5"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className={inputClass}
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={submitting} className={buttonClass}>
          {submitting ? 'Submitting…' : 'Submit use case'}
        </button>
      </form>
    </div>
  )
}
