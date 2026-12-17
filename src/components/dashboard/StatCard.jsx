// One big number on the dashboard.
export default function StatCard({ title, value, note }) {
  return (
    <div className="rounded border bg-white p-6">
      <p className="text-sm font-medium text-gray-600">{title}</p>
      <p className="mt-2 text-4xl font-bold">{value}</p>
      {note && <p className="mt-2 text-xs text-gray-500">{note}</p>}
    </div>
  )
}
