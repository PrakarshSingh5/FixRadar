export default function StatsBar({ stats }) {
  const items = [
    { label: 'Total errors', value: stats.total, color: 'text-white' },
    { label: 'Critical (8+)', value: stats.critical, color: 'text-red-400' },
    { label: 'Today', value: stats.today, color: 'text-blue-400' },
    { label: 'Avg severity', value: stats.avgSeverity, color: stats.avgSeverity >= 7 ? 'text-red-400' : stats.avgSeverity >= 5 ? 'text-yellow-400' : 'text-green-400' },
  ]

  return (
    <div className="grid grid-cols-4 gap-3">
      {items.map(({ label, value, color }) => (
        <div key={label} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">{label}</p>
          <p className={`text-2xl font-semibold ${color}`}>{value ?? '—'}</p>
        </div>
      ))}
    </div>
  )
}
