const STATUS_STYLES = {
  Idea: 'bg-gray-100 text-gray-700',
  Testing: 'bg-yellow-100 text-yellow-800',
  'In use': 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-800',
}

// Colored pill for a use case status.
export default function StatusBadge({ status }) {
  return (
    <span className={`whitespace-nowrap rounded px-2 py-1 text-xs ${STATUS_STYLES[status]}`}>
      {status}
    </span>
  )
}
