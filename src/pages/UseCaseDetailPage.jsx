import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useProfile'
import { inputClass } from '../components/AuthCard'
import StatusBadge from '../components/StatusBadge'
import { AI_TOOLS, STATUSES } from '../lib/useCaseOptions'

const primaryButton =
  'rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50'
const secondaryButton =
  'rounded border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50'
const dangerButton =
  'rounded border border-red-300 bg-white px-4 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50'

// One use case: details, editing, deleting and (for managers) the review.
// Buttons are shown or hidden for convenience only. RLS and the protect
// trigger in the database decide what is really allowed.
export default function UseCaseDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const { isManager } = useProfile()
  const navigate = useNavigate()

  const [useCase, setUseCase] = useState(null)
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Edit form
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [problem, setProblem] = useState('')
  const [aiTool, setAiTool] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [hours, setHours] = useState('')

  // Manager review form
  const [status, setStatus] = useState('Idea')
  const [comment, setComment] = useState('')

  const load = useCallback(async () => {
    const [uc, deps] = await Promise.all([
      supabase
        .from('use_cases')
        .select('*, departments(name), profiles(full_name)')
        .eq('id', id)
        .maybeSingle(),
      supabase.from('departments').select('id, name').order('name'),
    ])
    setLoading(false)
    if (uc.error) {
      setError(uc.error.message)
      return
    }
    setUseCase(uc.data)
    setDepartments(deps.data ?? [])
    if (uc.data) {
      setStatus(uc.data.status)
      setComment(uc.data.manager_comment ?? '')
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  if (loading) return <p className="text-gray-600">Loading…</p>
  if (!useCase) {
    return (
      <div>
        <BackLink />
        <p className="mt-4 text-gray-600">{error || 'This use case does not exist.'}</p>
      </div>
    )
  }

  const isOwner = useCase.user_id === user.id
  const canEdit = isOwner || isManager
  const canDelete = isOwner || isManager

  function startEditing() {
    setTitle(useCase.title)
    setProblem(useCase.problem)
    setAiTool(useCase.ai_tool)
    setDepartmentId(useCase.department_id)
    setHours(String(useCase.hours_saved_per_week))
    setError('')
    setEditing(true)
  }

  // Runs an update and reports when the database changed no row,
  // which is what RLS does when the user is not allowed.
  async function update(fields) {
    setBusy(true)
    setError('')
    const { data, error } = await supabase
      .from('use_cases')
      .update(fields)
      .eq('id', id)
      .select('id')
    setBusy(false)
    if (error) {
      setError(error.message)
      return false
    }
    if (!data?.length) {
      setError('You are not allowed to change this use case.')
      return false
    }
    await load()
    return true
  }

  async function handleSave(event) {
    event.preventDefault()
    const ok = await update({
      title: title.trim(),
      problem: problem.trim(),
      ai_tool: aiTool,
      department_id: departmentId,
      hours_saved_per_week: Number(hours),
    })
    if (ok) setEditing(false)
  }

  async function handleReview(event) {
    event.preventDefault()
    await update({ status, manager_comment: comment.trim() || null })
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)) return
    setBusy(true)
    setError('')
    const { data, error } = await supabase.from('use_cases').delete().eq('id', id).select('id')
    setBusy(false)
    if (error) return setError(error.message)
    if (!data?.length) return setError('You are not allowed to delete this use case.')
    navigate('/', { replace: true })
  }

  return (
    <div className="max-w-3xl">
      <BackLink />

      {editing ? (
        <form onSubmit={handleSave} className="mt-4 space-y-4 rounded border bg-white p-6">
          <h1 className="text-xl font-bold">Edit use case</h1>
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
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy ? 'Saving…' : 'Save changes'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditing(false)}
              className={secondaryButton}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-4 rounded border bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-2xl font-bold">{useCase.title}</h1>
            <StatusBadge status={useCase.status} />
          </div>
          <p className="mt-2 text-sm text-gray-600">
            {useCase.departments?.name} · {useCase.profiles?.full_name} · created{' '}
            {new Date(useCase.created_at).toLocaleDateString()}
            {useCase.updated_at !== useCase.created_at &&
              ` · updated ${new Date(useCase.updated_at).toLocaleDateString()}`}
          </p>
          <p className="mt-2 text-sm text-gray-600">
            {useCase.ai_tool} · {Number(useCase.hours_saved_per_week)} hours saved per week
          </p>
          <p className="mt-6 text-sm font-semibold">Problem it solves</p>
          <p className="mt-1 whitespace-pre-wrap">{useCase.problem}</p>

          {useCase.manager_comment && (
            <div className="mt-6 rounded bg-gray-50 p-4">
              <p className="text-sm font-semibold">Manager comment</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{useCase.manager_comment}</p>
            </div>
          )}

          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

          {(canEdit || canDelete) && (
            <div className="mt-6 flex gap-2">
              {canEdit && (
                <button onClick={startEditing} disabled={busy} className={secondaryButton}>
                  Edit
                </button>
              )}
              {canDelete && (
                <button onClick={handleDelete} disabled={busy} className={dangerButton}>
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {isManager && !editing && (
        <form onSubmit={handleReview} className="mt-6 space-y-4 rounded border bg-white p-6">
          <h2 className="text-lg font-semibold">Manager review</h2>
          <label className="block text-sm font-medium">
            Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={inputClass}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Comment
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Visible to the author of this use case"
              className={inputClass}
            />
          </label>
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy ? 'Saving…' : 'Save review'}
          </button>
        </form>
      )}
    </div>
  )
}

// Goes back to the review list when the page was opened from there.
function BackLink() {
  const location = useLocation()
  const fromReview = location.state?.from === '/review'
  return (
    <Link to={fromReview ? '/review' : '/'} className="text-sm text-blue-600 hover:underline">
      {fromReview ? '← Back to review' : '← Back to my use cases'}
    </Link>
  )
}
