import { Worker } from 'bullmq'
import { redisConnection } from '../lib/queue.js'
import { getGitBlame, getCodeContext, getCommitDiff } from '../services/githubService.js'
import { analyseError, scoreSeverity } from '../services/claudeService.js'
import { saveReport, supabase } from '../lib/db.js'
import { sendSlackAlert } from '../services/slackService.js'

export function startWorker() {
  const worker = new Worker('error-analysis', processJob, {
    connection: redisConnection,
    concurrency: 3,
  })

  worker.on('completed', job => console.log(`Job ${job.id} done: ${job.data.title}`))
  worker.on('failed', (job, err) => console.error(`Job ${job?.id} failed:`, err.message))
  worker.on('error', err => console.error('Worker error:', err.message))

  console.log('Analysis worker started')
  return worker
}

async function processJob(job) {
  const data = job.data
  console.log(`Processing: ${data.title} for team: ${data.teamId}`)

  // Fetch team settings from DB to get GitHub token and repo info
  const { data: team } = await supabase
    .from('teams')
    .select('*')
    .eq('id', data.teamId)
    .single()

  const repoOwner = data.repoOwner || team?.repo_owner
  const repoName = data.repoName || team?.repo_name
  const githubToken = team?.github_token || process.env.GITHUB_TOKEN

  const appFrame = findAppFrame(data.stacktrace || [])
  const affectedFile = appFrame?.filename || ''
  const affectedLine = appFrame?.lineno || 0

  await job.updateProgress(15)

  let codeContext = null
  let blameInfo = null
  let commitDiff = null

  if (repoOwner && repoName && affectedFile) {
    const cleanPath = cleanFilePath(affectedFile)

    const [ctxResult, blameResult] = await Promise.allSettled([
      getCodeContext(repoOwner, repoName, cleanPath, affectedLine, 15, githubToken),
      getGitBlame(repoOwner, repoName, cleanPath, affectedLine, githubToken),
    ])

    codeContext = ctxResult.status === 'fulfilled' ? ctxResult.value : null
    blameInfo = blameResult.status === 'fulfilled' ? blameResult.value : null

    if (blameInfo?.commitSha) {
      commitDiff = await getCommitDiff(repoOwner, repoName, blameInfo.commitSha, githubToken).catch(() => null)
    }
  }

  await job.updateProgress(50)

  let aiAnalysis
  try {
    aiAnalysis = await analyseError({
      errorTitle: data.title,
      errorLevel: data.level,
      culprit: data.culprit,
      stacktrace: data.stacktrace,
      codeContext,
      blameInfo,
      commitDiff,
      environment: data.environment,
    })
  } catch (claudeErr) {
    console.error('⚠️  Claude AI failed:', claudeErr.message)
    // Fallback: save report without AI analysis so it still appears in dashboard
    aiAnalysis = {
      explanation: `AI analysis unavailable: ${claudeErr.message}. Please check your Anthropic API credits at console.anthropic.com.`,
      rootCause: 'Claude AI call failed — see explanation for details.',
      suggestedFix: 'Add Anthropic API credits to enable AI-powered analysis.',
      fixCode: null,
      severityScore: scoreSeverity(data.level),
      affectedUsers: 'Unknown — AI analysis unavailable',
      timeToFix: 'Unknown',
      preventionTip: null,
    }
  }

  await job.updateProgress(80)

  const report = {
    errorId: data.errorId,
    teamId: data.teamId,
    title: data.title,
    level: data.level,
    culprit: data.culprit,
    environment: data.environment,
    affectedFile,
    affectedLine,
    causeCommit: blameInfo?.commitSha || null,
    causeAuthor: blameInfo?.authorName || null,
    prNumber: blameInfo?.prNumber || null,
    prUrl: blameInfo?.prUrl || null,
    explanation: aiAnalysis.explanation,
    rootCause: aiAnalysis.rootCause,
    suggestedFix: aiAnalysis.suggestedFix,
    fixCode: aiAnalysis.fixCode,
    severityScore: aiAnalysis.severityScore || scoreSeverity(data.level),
    affectedUsers: aiAnalysis.affectedUsers,
    timeToFix: aiAnalysis.timeToFix,
    preventionTip: aiAnalysis.preventionTip,
    rawPayload: data.rawPayload,
  }

  let savedReport = report
  try {
    savedReport = await saveReport(report)
    console.log('✅ Report saved to DB:', savedReport.id)
  } catch (dbErr) {
    console.error('❌ DB save failed:', dbErr.message)
  }

  await sendSlackAlert({
    channel: team?.slack_channel || '#engineering',
    report: savedReport,
    dashboardUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  })

  await job.updateProgress(100)
  return { success: true, reportId: savedReport.id }
}

function findAppFrame(frames) {
  const skip = ['node_modules', 'webpack', '<anonymous>', 'native', 'internal/', 'bootstrap']
  return [...frames].reverse().find(f => {
    const file = f.filename || ''
    return !skip.some(p => file.includes(p)) && file.length > 0
  }) || frames[frames.length - 1] || null
}

function cleanFilePath(filepath) {
  return filepath.replace(/^app:\/\/\//, '').replace(/^\//, '').split('?')[0]
}
