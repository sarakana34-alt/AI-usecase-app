// A small table of { label, value } rows on the dashboard.
export default function BreakdownCard({ title, rows, valueLabel, note }) {
  return (
    <div className="rounded border bg-white p-6">
      <p className="text-sm font-medium text-gray-600">{title}</p>
      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-gray-500">
            <th className="pb-1 font-normal"></th>
            <th className="pb-1 text-right font-normal">{valueLabel}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t">
              <td className="py-2">{row.label}</td>
              <td className="py-2 text-right font-medium">{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {note && <p className="mt-2 text-xs text-gray-500">{note}</p>}
    </div>
  )
}
