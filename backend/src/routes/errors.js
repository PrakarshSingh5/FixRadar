import { Router } from 'express'
import { getTeamReports, supabase } from '../lib/db.js'

const router = Router()

router.get('/', async (req, res) => {
  try {
    const teamId = req.query.teamId || 'test-team'
    const limit = parseInt(req.query.limit) || 50
    const reports = await getTeamReports(teamId, limit)
    res.json({ reports, count: reports.length })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/stats/:teamId', async (req, res) => {
  try {
    const { data: reports } = await supabase
      .from('error_reports')
      .select('level, severity_score, created_at')
      .eq('team_id', req.params.teamId)
      .order('created_at', { ascending: false })
      .limit(200)

    if (!reports) return res.json({ total: 0, critical: 0, today: 0, avgSeverity: 0 })

    const critical = reports.filter(r => r.severity_score >= 8).length
    const today = reports.filter(
      r => new Date(r.created_at) > new Date(Date.now() - 86400000)
    ).length
    const avgSeverity =
      reports.reduce((s, r) => s + (r.severity_score || 0), 0) / (reports.length || 1)

    res.json({
      total: reports.length,
      critical,
      today,
      avgSeverity: Math.round(avgSeverity * 10) / 10,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('error_reports')
      .select('*')
      .eq('id', req.params.id)
      .single()

    if (error) return res.status(404).json({ error: 'Not found' })
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
