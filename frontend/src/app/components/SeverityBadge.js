export default function SeverityBadge({ level, score }) {
  const config = {
    fatal:   { bg: 'bg-red-950',    text: 'text-red-400',    border: 'border-red-800' },
    error:   { bg: 'bg-orange-950', text: 'text-orange-400', border: 'border-orange-800' },
    warning: { bg: 'bg-yellow-950', text: 'text-yellow-400', border: 'border-yellow-800' },
    info:    { bg: 'bg-blue-950',   text: 'text-blue-400',   border: 'border-blue-800' },
  }

  const style = config[level?.toLowerCase()] || config.error

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border ${style.bg} ${style.text} ${style.border}`}>
      {level?.toUpperCase() || 'ERROR'}
    </span>
  )
}
