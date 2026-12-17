import { useAuth } from '../hooks/useAuth'
import { useUseCases } from '../hooks/useUseCases'

const STATUS_STYLES = {
  submitted: 'bg-gray-100 text-gray-700',
  in_review: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
}

// Start page for logged-in users: the list of all use cases.
export default function HomePage() {
  const { user } = useAuth()
  const { useCases, loading, error } = useUseCases()
  const name = user?.user_metadata?.full_name || user?.email

  return (
    <div>
      <h1 className="text-2xl font-bold">Welcome, {name}</h1>
      <h2 className="mt-8 text-lg font-semibold">Use cases</h2>

      {loading && <p className="mt-4 text-gray-600">Loading…</p>}
      {error && <p className="mt-4 text-red-600">Could not load use cases: {error.message}</p>}
      {!loading && !error && useCases.length === 0 && (
        <p className="mt-4 text-gray-600">No use cases yet.</p>
      )}

      {useCases.length > 0 && (
        <table className="mt-4 w-full border bg-white text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3">Title</th>
              <th className="p-3">Department</th>
              <th className="p-3">Author</th>
              <th className="p-3">Status</th>
              <th className="p-3">Created</th>
            </tr>
          </thead>
          <tbody>
            {useCases.map((uc) => (
              <tr key={uc.id} className="border-t">
                <td className="p-3 font-medium">{uc.title}</td>
                <td className="p-3">{uc.departments?.name}</td>
                <td className="p-3">{uc.profiles?.full_name}</td>
                <td className="p-3">
                  <span className={`rounded px-2 py-1 text-xs ${STATUS_STYLES[uc.status]}`}>
                    {uc.status.replace('_', ' ')}
                  </span>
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
