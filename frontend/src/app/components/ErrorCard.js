import Link from 'next/link'
import SeverityBadge from './SeverityBadge'

export default function ErrorCard({ report }) {
  const timeAgo = getTimeAgo(report.created_at)

  return (
    <Link href={`/errors/${report.id}`}>
      <div className="bg-slate-800 border border-slate-700 hover:border-slate-500 rounded-xl p-4 transition-all hover:bg-slate-750 cursor-pointer group">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">

            {/* Top row */}
            <div className="flex items-center gap-2 mb-1.5">
              <SeverityBadge level={report.level} score={report.severity_score} />
              <span className="text-xs text-slate-500">{timeAgo}</span>
              {report.environment && (
                <span className="text-xs text-slate-600 bg-slate-700 px-2 py-0.5 rounded">
                  {report.environment}
                </span>
              )}
            </div>

            {/* Title */}
            <p className="text-sm font-medium text-white group-hover:text-blue-300 transition-colors truncate">
              {report.title}
            </p>

            {/* Culprit */}
            {report.culprit && (
              <p className="text-xs text-slate-500 font-mono truncate mt-0.5">{report.culprit}</p>
            )}

            {/* AI explanation preview */}
            {report.explanation && (
              <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                {report.explanation}
              </p>
            )}
          </div>

          {/* Severity score */}
          <div className={`text-lg font-bold shrink-0 ${
            report.severity_score >= 8 ? 'text-red-400' :
            report.severity_score >= 5 ? 'text-yellow-400' : 'text-green-400'
          }`}>
            {report.severity_score}
          </div>
        </div>

        {/* Bottom row */}
        {(report.cause_author || report.time_to_fix) && (
          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-700">
            {report.cause_author && (
              <span className="text-xs text-slate-500">
                By <span className="text-slate-300">{report.cause_author}</span>
              </span>
            )}
            {report.time_to_fix && (
              <span className="text-xs text-slate-500">
                Fix: <span className="text-green-400">{report.time_to_fix}</span>
              </span>
            )}
            {report.affected_users && (
              <span className="text-xs text-slate-500 truncate">{report.affected_users}</span>
            )}
          </div>
        )}
      </div>
    </Link>
  )
}

function getTimeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}
