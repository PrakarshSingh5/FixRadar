import { Router } from 'express'
import crypto from 'crypto'
import { enqueueAnalysis } from '../lib/queue.js'

const router = Router()

// Sentry webhook — set URL in Sentry: Settings → Developer Settings → Webhooks
router.post('/sentry', async (req, res) => {
  try {
    const payload = JSON.parse(req.body.toString())

    if (payload.action !== 'created' && payload.action !== 'triggered') {
      return res.status(200).json({ message: 'ignored' })
    }

    const event = payload.data?.event || payload.data?.issue
    if (!event) return res.status(200).json({ message: 'no event' })

    const errorData = {
      source: 'sentry',
      errorId: event.id || event.event_id || `sentry-${Date.now()}`,
      teamId: req.headers['x-team-id'] || 'test-team',
      title: event.title || event.metadata?.title || 'Unknown error',
      level: event.level || 'error',
      culprit: event.culprit || '',
      platform: event.platform || 'javascript',
      environment: event.environment || 'production',
      timestamp: event.timestamp || new Date().toISOString(),
      stacktrace: extractStackTrace(event),
      repoOwner: req.headers['x-repo-owner'] || process.env.DEFAULT_REPO_OWNER || '',
      repoName: req.headers['x-repo-name'] || process.env.DEFAULT_REPO_NAME || '',
      rawPayload: payload,
    }

    const jobId = await enqueueAnalysis(errorData)
    res.status(200).json({ received: true, jobId })
  } catch (err) {
    console.error('Sentry webhook error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Test endpoint — simulate a real error without Sentry
router.post('/test', async (req, res) => {
  const fakeError = {
    source: 'test',
    errorId: `test-${Date.now()}`,
    teamId: req.body.teamId || 'test-team',
    title: req.body.title || 'TypeError: Cannot read properties of null (reading "price")',
    level: req.body.level || 'error',
    culprit: req.body.culprit || 'src/checkout.js in processPayment',
    platform: 'javascript',
    environment: 'production',
    timestamp: new Date().toISOString(),
    stacktrace: req.body.stacktrace || [
      {
        filename: 'src/checkout.js',
        lineno: 47,
        function: 'processPayment',
        context: 'const total = cart.items.reduce((sum, item) => sum + item.price * item.qty, 0)',
      },
      {
        filename: 'src/cart.js',
        lineno: 12,
        function: 'calculateTotal',
        context: 'return items.map(i => i.price * i.qty)',
      },
    ],
    repoOwner: req.body.repoOwner || '',
    repoName: req.body.repoName || '',
    rawPayload: req.body,
  }

  const jobId = await enqueueAnalysis(fakeError)
  res.json({ message: 'Test error queued', jobId, error: fakeError })
})

function extractStackTrace(event) {
  const frames = []
  const rawFrames =
    event.exception?.values?.[0]?.stacktrace?.frames ||
    event.stacktrace?.frames ||
    []

  for (const frame of rawFrames.slice(-10)) {
    frames.push({
      filename: frame.filename || frame.abs_path || '',
      lineno: frame.lineno || 0,
      function: frame.function || frame.module || '',
      context: frame.context_line || '',
    })
  }
  return frames
}

export default router
