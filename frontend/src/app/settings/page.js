'use client'
import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import Sidebar from '../components/Sidebar'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export default function SettingsPage() {
  const [status, setStatus] = useState('idle') // idle | saving | saved | error
  const [errorMsg, setErrorMsg] = useState('')
  const [teamId, setTeamId] = useState(null)
  const [form, setForm] = useState({
    repoOwner: '',
    repoName: '',
    githubToken: '',
    slackChannel: '#engineering',
  })

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setTeamId(session.user.id)
    })
  }, [])

  // Load existing team settings
  useEffect(() => {
    if (!teamId) return
    fetch(`${API}/api/teams/${teamId}`)
      .then(r => r.json())
      .then(data => {
        if (!data.error) {
          setForm(f => ({
            ...f,
            repoOwner: data.repo_owner || '',
            repoName: data.repo_name || '',
            slackChannel: data.slack_channel || '#engineering',
          }))
        }
      })
      .catch(() => {}) // silently ignore if team doesn't exist yet
  }, [])

  function handleChange(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!teamId) return
    setStatus('saving')
    setErrorMsg('')

    try {
      const res = await fetch(`${API}/api/teams/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamId,
          repoOwner: form.repoOwner,
          repoName: form.repoName,
          githubToken: form.githubToken || undefined,
          slackChannel: form.slackChannel,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Save failed')
      }

      setStatus('saved')
      setTimeout(() => setStatus('idle'), 3000)
    } catch (err) {
      setStatus('error')
      setErrorMsg(err.message)
      setTimeout(() => setStatus('idle'), 4000)
    }
  }

  const webhookUrl = typeof window !== 'undefined'
    ? `${window.location.origin.replace(/:\d+$/, ':3001')}/webhooks/sentry`
    : 'http://localhost:3001/webhooks/sentry'

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-2xl mx-auto">
          <h1 className="text-2xl font-semibold text-white mb-1">Settings</h1>
          <p className="text-slate-400 text-sm mb-8">Connect your tools to FixRadar</p>

          <form onSubmit={handleSave} className="space-y-6">

            {/* GitHub Section */}
            <Section title="GitHub" description="Used to fetch code context and git blame when an error fires">
              <Field
                label="Repository owner"
                placeholder="e.g. acme-corp"
                name="repoOwner"
                value={form.repoOwner}
                onChange={handleChange}
              />
              <Field
                label="Repository name"
                placeholder="e.g. web-app"
                name="repoName"
                value={form.repoName}
                onChange={handleChange}
              />
              <Field
                label="GitHub personal access token"
                placeholder="ghp_xxxxxxxxxxxx"
                name="githubToken"
                type="password"
                value={form.githubToken}
                onChange={handleChange}
                hint="Create at github.com/settings/tokens → Fine-grained tokens → repo:read access. Stored securely in your database, not in any config file."
              />
            </Section>

            {/* Sentry Section */}
            <Section title="Sentry" description="Paste this URL as your Sentry webhook endpoint">
              <div className="bg-slate-900 border border-slate-700 rounded-lg p-3">
                <p className="text-xs text-slate-500 mb-1">Your webhook URL</p>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-mono text-blue-400 flex-1 break-all">{webhookUrl}</p>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(webhookUrl)}
                    className="text-xs text-slate-500 hover:text-white bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded transition-colors shrink-0"
                  >
                    Copy
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                In Sentry: Settings → Developer Settings → Internal Integrations → Add Webhook
              </p>
              <p className="text-xs text-slate-500">
                Add headers: <span className="font-mono text-slate-400">x-repo-owner: {form.repoOwner || 'your-org'}</span> and <span className="font-mono text-slate-400">x-repo-name: {form.repoName || 'your-repo'}</span>
              </p>
            </Section>

            {/* Slack Section */}
            <Section title="Slack" description="Where to send error alerts">
              <Field
                label="Alert channel"
                placeholder="#engineering"
                name="slackChannel"
                value={form.slackChannel}
                onChange={handleChange}
                hint="Set SLACK_BOT_TOKEN in your backend .env — get it from api.slack.com/apps with chat:write permission"
              />
            </Section>

            {/* Save button */}
            <button
              type="submit"
              disabled={status === 'saving'}
              className={`w-full py-2.5 text-white text-sm rounded-lg transition-all font-medium ${
                status === 'saving' ? 'bg-blue-700 cursor-not-allowed opacity-70' :
                status === 'saved'  ? 'bg-green-600 hover:bg-green-500' :
                status === 'error'  ? 'bg-red-600 hover:bg-red-500' :
                'bg-blue-600 hover:bg-blue-500'
              }`}
            >
              {status === 'saving' ? '⏳ Saving...' :
               status === 'saved'  ? '✓ Saved to database!' :
               status === 'error'  ? `✗ ${errorMsg}` :
               'Save settings'}
            </button>

          </form>

          {/* Info box */}
          <div className="mt-6 bg-blue-950 border border-blue-800 rounded-xl p-4">
            <p className="text-xs text-blue-300 font-medium mb-1">💡 How GitHub token is used</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              When a production error fires, FixRadar uses your GitHub token to fetch the exact lines
              of code that caused it and run git blame to find the commit. Your token is stored in
              Supabase and never exposed to the frontend.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}

function Section({ title, description, children }) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
      <h2 className="text-sm font-medium text-white mb-0.5">{title}</h2>
      <p className="text-xs text-slate-500 mb-4">{description}</p>
      <div className="space-y-3">{children}</div>
    </div>
  )
}

function Field({ label, placeholder, name, type = 'text', hint, value, onChange }) {
  return (
    <div>
      <label className="block text-xs text-slate-400 mb-1">{label}</label>
      <input
        type={type}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500"
      />
      {hint && <p className="text-xs text-slate-600 mt-1">{hint}</p>}
    </div>
  )
}
