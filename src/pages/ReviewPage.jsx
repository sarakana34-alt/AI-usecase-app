import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useProfile } from '../hooks/useProfile'
import { useUseCases } from '../hooks/useUseCases'
import { inputClass } from '../components/AuthCard'
import StatusBadge from '../components/StatusBadge'
import { STATUSES } from '../lib/useCaseOptions'

// Manager review: all use cases from all employees, filterable by status
// and department. Status and comment are changed on the detail page.
// Hiding this page from employees is a convenience: RLS only returns
// their own use cases anyway.
export default function ReviewPage() {
  const { profile, isManager } = useProfile()
  const [status, setStatus] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [departments, setDepartments] = useState([])
  const { useCases, loading, error } = useUseCases({ status, departmentId })

  useEffect(() => {
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data }) => setDepartments(data ?? []))
  }, [])

  if (!profile) return <p className="text-gray-600">Loading…</p>
  if (!isManager) return <p className="text-gray-600">Only managers can see this page.</p>

  return (
    <div>
      <h1 className="text-2xl font-bold">Review use cases</h1>

      <div className="mt-6 flex flex-wrap gap-4">
        <label className="block text-sm font-medium">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Department
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className={inputClass}
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && <p className="mt-4 text-gray-600">Loading…</p>}
      {error && <p className="mt-4 text-red-600">Could not load use cases: {error.message}</p>}
      {!loading && !error && useCases.length === 0 && (
        <p className="mt-4 text-gray-600">No use cases match these filters.</p>
      )}

      {!loading && useCases.length > 0 && (
        <table className="mt-4 w-full border bg-white text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3">Title</th>
              <th className="p-3">Author</th>
              <th className="p-3">Department</th>
              <th className="p-3">AI tool</th>
              <th className="p-3 text-right">Hours / week</th>
              <th className="p-3">Status</th>
              <th className="p-3">Created</th>
            </tr>
          </thead>
          <tbody>
            {useCases.map((uc) => (
              <tr key={uc.id} className="border-t">
                <td className="p-3 font-medium">
                  <Link
                    to={`/use-cases/${uc.id}`}
                    state={{ from: '/review' }}
                    className="text-blue-700 hover:underline"
                  >
                    {uc.title}
                  </Link>
                </td>
                <td className="p-3">{uc.profiles?.full_name}</td>
                <td className="p-3">{uc.departments?.name}</td>
                <td className="p-3">{uc.ai_tool}</td>
                <td className="p-3 text-right">{Number(uc.hours_saved_per_week)}</td>
                <td className="p-3">
                  <StatusBadge status={uc.status} />
                </td>
                <td className="p-3">{new Date(uc.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
