import { Router } from 'express'
import { supabase } from '../lib/db.js'

const router = Router()

// Save / update settings for a team from the Settings page
router.post('/settings', async (req, res) => {
  try {
    const { teamId, repoOwner, repoName, githubToken, slackChannel } = req.body
    if (!teamId) return res.status(400).json({ error: 'teamId is required' })

    // Build update object — only include githubToken if provided (don't overwrite with empty)
    const updates = {
      repo_owner: repoOwner || null,
      repo_name: repoName || null,
      slack_channel: slackChannel || '#engineering',
      ...(githubToken ? { github_token: githubToken } : {}),
    }

    // Try update first, then insert if team doesn't exist
    const { data: existing } = await supabase
      .from('teams').select('id').eq('id', teamId).single()

    let result
    if (existing) {
      result = await supabase
        .from('teams').update(updates).eq('id', teamId).select().single()
    } else {
      result = await supabase
        .from('teams')
        .insert({ id: teamId, name: teamId, ...updates })
        .select().single()
    }

    if (result.error) return res.status(400).json({ error: result.error.message })
    console.log(`✅ Team settings saved for: ${teamId}`)
    res.json({ success: true, data: result.data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Create new team
router.post('/', async (req, res) => {
  try {
    const { name, slackChannel, repoOwner, repoName } = req.body
    const { data, error } = await supabase
      .from('teams')
      .insert({ name, slack_channel: slackChannel, repo_owner: repoOwner, repo_name: repoName })
      .select().single()

    if (error) return res.status(400).json({ error: error.message })
    res.status(201).json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get team by ID — returns repo info (but never exposes github_token to frontend)
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('teams')
      .select('id, name, slack_channel, repo_owner, repo_name, created_at')
      .eq('id', req.params.id)
      .single()
    if (error) return res.status(404).json({ error: 'Not found' })
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
