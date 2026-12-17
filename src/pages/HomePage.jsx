import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useUseCases } from '../hooks/useUseCases'
import StatusBadge from '../components/StatusBadge'

// Start page for logged-in users: "My use cases", newest first.
export default function HomePage() {
  const { user } = useAuth()
  const { useCases, loading, error } = useUseCases({ userId: user.id })
  const name = user?.user_metadata?.full_name || user?.email

  return (
    <div>
      <h1 className="text-2xl font-bold">Welcome, {name}</h1>
      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold">My use cases</h2>
        <Link
          to="/use-cases/new"
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          New use case
        </Link>
      </div>

      {loading && <p className="mt-4 text-gray-600">Loading…</p>}
      {error && <p className="mt-4 text-red-600">Could not load use cases: {error.message}</p>}
      {!loading && !error && useCases.length === 0 && (
        <p className="mt-4 text-gray-600">You have not added any use cases yet.</p>
      )}

      {useCases.length > 0 && (
        <table className="mt-4 w-full border bg-white text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3">Title</th>
              <th className="p-3">AI tool</th>
              <th className="p-3 text-right">Hours saved / week</th>
              <th className="p-3">Status</th>
              <th className="p-3">Created</th>
            </tr>
          </thead>
          <tbody>
            {useCases.map((uc) => (
              <tr key={uc.id} className="border-t">
                <td className="p-3 font-medium">
                  <Link to={`/use-cases/${uc.id}`} className="text-blue-700 hover:underline">
                    {uc.title}
                  </Link>
                </td>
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
