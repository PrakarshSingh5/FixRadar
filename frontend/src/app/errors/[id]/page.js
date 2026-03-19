'use client'
import useSWR from 'swr'
import Link from 'next/link'
import Sidebar from '../../components/Sidebar'
import SeverityBadge from '../../components/SeverityBadge'
import CodeBlock from '../../components/CodeBlock'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
const fetcher = url => fetch(url).then(r => r.json())

export default function ErrorDetailPage({ params }) {
  const { data: report, isLoading } = useSWR(
    `${API}/api/errors/${params.id}`,
    fetcher
  )

  if (isLoading) {
    return (
      <div className="flex h-screen">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="max-w-3xl mx-auto space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-24 bg-slate-800 rounded-xl animate-pulse" />
            ))}
          </div>
        </main>
      </div>
    )
  }

  if (!report || report.error) {
    return (
      <div className="flex h-screen">
        <Sidebar />
        <main className="flex-1 p-6 flex items-center justify-center">
          <div className="text-center">
            <p className="text-slate-400 mb-4">Report not found</p>
            <Link href="/" className="text-blue-400 hover:underline">← Back to dashboard</Link>
          </div>
        </main>
      </div>
    )
  }

  const severityColor =
    report.severity_score >= 8 ? 'text-red-400' :
    report.severity_score >= 5 ? 'text-yellow-400' : 'text-green-400'

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-3xl mx-auto">

          {/* Back */}
          <Link href="/" className="text-slate-400 hover:text-white text-sm flex items-center gap-1 mb-5 w-fit">
            ← Back to all errors
          </Link>

          {/* Title */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <SeverityBadge level={report.level} score={report.severity_score} />
              <span className="text-xs text-slate-500">
                {new Date(report.created_at).toLocaleString()}
              </span>
            </div>
            <h1 className="text-xl font-semibold text-white leading-snug">{report.title}</h1>
            {report.culprit && (
              <p className="text-slate-400 text-sm mt-1 font-mono">{report.culprit}</p>
            )}
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-4 gap-3 mb-6">
            {[
              { label: 'Severity', value: <span className={severityColor}>{report.severity_score}/10</span> },
              { label: 'Affected users', value: report.affected_users || '—' },
              { label: 'Est. fix time', value: report.time_to_fix || '—' },
              { label: 'Environment', value: report.environment || 'production' },
            ].map(({ label, value }) => (
              <div key={label} className="bg-slate-800 rounded-xl p-3 border border-slate-700">
                <p className="text-xs text-slate-500 mb-1">{label}</p>
                <p className="text-sm font-medium text-white">{value}</p>
              </div>
            ))}
          </div>

          {/* AI Analysis */}
          <div className="space-y-4">

            <Section title="What happened" icon="💥">
              <p className="text-slate-300 text-sm leading-relaxed">{report.explanation}</p>
            </Section>

            <Section title="Root cause" icon="🔍">
              <p className="text-slate-300 text-sm leading-relaxed">{report.root_cause}</p>
            </Section>

            <Section title="Suggested fix" icon="🔧">
              <p className="text-slate-300 text-sm leading-relaxed mb-3">{report.suggested_fix}</p>
              {report.fix_code && <CodeBlock code={report.fix_code} />}
            </Section>

            {/* Blame info */}
            {(report.cause_author || report.cause_commit) && (
              <Section title="Cause commit" icon="📅">
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <p className="text-white text-sm font-medium">{report.cause_author || 'Unknown author'}</p>
                    <p className="text-slate-400 text-xs font-mono mt-0.5">
                      {report.cause_commit?.substring(0, 12)}
                    </p>
                  </div>
                  {report.pr_url && (
                    <a
                      href={report.pr_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 text-xs border border-blue-800 rounded px-2 py-1 hover:border-blue-600 transition-colors"
                    >
                      PR #{report.pr_number} →
                    </a>
                  )}
                </div>
              </Section>
            )}

            {report.prevention_tip && (
              <Section title="Prevention tip" icon="🛡️">
                <p className="text-slate-300 text-sm leading-relaxed">{report.prevention_tip}</p>
              </Section>
            )}

          </div>
        </div>
      </main>
    </div>
  )
}

function Section({ title, icon, children }) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
      <h2 className="text-sm font-medium text-slate-400 mb-3 flex items-center gap-2">
        <span>{icon}</span> {title}
      </h2>
      {children}
    </div>
  )
}
