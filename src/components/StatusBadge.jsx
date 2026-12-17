const STATUS_STYLES = {
  submitted: 'bg-gray-100 text-gray-700',
  in_review: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
}

export const STATUSES = ['submitted', 'in_review', 'approved', 'rejected']

export function statusLabel(status) {
  return status.replace('_', ' ')
}

// Colored pill for a use case status.
export default function StatusBadge({ status }) {
  return (
    <span className={`rounded px-2 py-1 text-xs ${STATUS_STYLES[status]}`}>
      {statusLabel(status)}
    </span>
  )
}
