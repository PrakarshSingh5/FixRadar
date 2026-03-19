'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { supabase } from '../lib/supabase'
import Sidebar from './components/Sidebar'
import ErrorCard from './components/ErrorCard'
import StatsBar from './components/StatsBar'
import EmptyState from './components/EmptyState'

const fetcher = (url) => fetch(url).then((res) => res.json())
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export default function Dashboard() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  // Real Supabase Auth check
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push('/login')
      } else {
        setUser(session.user)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.push('/login')
      } else {
        setUser(session.user)
      }
    })

    return () => subscription.unsubscribe()
  }, [router])

  // Use the unique user ID as the team ID for this demo
  const teamId = user?.id

  // Data fetching using the logged-in user's ID
  const { data: errorData, mutate } = useSWR(
    teamId ? `${API}/api/errors?teamId=${teamId}` : null,
    fetcher,
    { refreshInterval: 15000 }
  )
  const { data: stats } = useSWR(
    teamId ? `${API}/api/errors/stats/${teamId}` : null,
    fetcher,
    { refreshInterval: 15000 }
  )

  if (!user) return <div className="min-h-screen bg-[#020617]" /> // Loading skeleton state

  const reports = errorData?.reports || []
  const filteredReports = reports.filter((r) => {
    const matchesSearch =
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.culprit.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || r.level.toLowerCase() === filter.toLowerCase()
    return matchesSearch && matchesFilter
  })

  async function triggerTestError() {
    try {
      await fetch(`${API}/webhooks/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId, title: 'TypeError: Cannot read properties of null (reading "price")', culprit: 'src/checkout.js in processPayment' }),
      })
      setTimeout(() => mutate(), 1500)
    } catch (err) {
      console.error('Trigger failed:', err)
    }
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />

      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-5xl mx-auto">

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-white">Error Reports</h1>
              <p className="text-slate-400 text-sm mt-1">
                AI-analysed production bugs — real causes, real fixes
              </p>
            </div>
            <button
              onClick={triggerTestError}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded-lg transition-colors"
            >
              + Trigger test error
            </button>
          </div>

          {/* Stats */}
          {stats && <StatsBar stats={stats} />}

          {/* Filters */}
          <div className="flex gap-3 mb-5 mt-6">
            <input
              type="text"
              placeholder="Search errors, files, authors..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            {['all', 'fatal', 'error', 'warning'].map(lvl => (
              <button
                key={lvl}
                onClick={() => setFilter(lvl)}
                className={`px-3 py-2 text-xs rounded-lg capitalize transition-colors ${
                  filter === lvl
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          {/* Error list */}
          {filteredReports.length === 0 ? (
            <EmptyState onTest={triggerTestError} />
          ) : (
            <div className="space-y-3">
              {filteredReports.map(report => (
                <ErrorCard key={report.id} report={report} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
