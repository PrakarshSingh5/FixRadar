import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function analyseError({ errorTitle, errorLevel, culprit, stacktrace, codeContext, blameInfo, commitDiff, environment }) {
  const stackStr = stacktrace?.length
    ? stacktrace.map(f => `  at ${f.function} (${f.filename}:${f.lineno})\n     ${f.context}`).join('\n')
    : 'No stack trace available'

  const codeStr = codeContext?.lines?.length
    ? codeContext.lines.map(l => `${l.isErrorLine ? '>>>' : '   '} ${String(l.number).padStart(4)} | ${l.text}`).join('\n')
    : 'No code context available'

  const blameStr = blameInfo
    ? `Commit: ${blameInfo.commitSha?.substring(0, 8)} by ${blameInfo.authorName} on ${new Date(blameInfo.commitDate).toLocaleDateString()}\nMessage: ${blameInfo.commitMessage}\n${blameInfo.prTitle ? `PR #${blameInfo.prNumber}: ${blameInfo.prTitle}` : ''}`
    : 'Git blame not available (no GitHub repo configured)'

  const diffStr = commitDiff?.files?.length
    ? commitDiff.files.slice(0, 3).map(f => `File: ${f.filename}\n${f.patch?.substring(0, 600)}`).join('\n\n')
    : 'No diff available'

  const prompt = `Analyse this production error and respond ONLY with a valid JSON object matching this exact schema:

{
  "explanation": "2-3 sentence plain English explanation of what went wrong. No jargon.",
  "rootCause": "One sentence technical root cause.",
  "suggestedFix": "1-2 sentence plain English description of the fix.",
  "fixCode": "The exact code change needed as a string, or null if not applicable.",
  "severityScore": <integer 1-10>,
  "affectedUsers": "Who is impacted, e.g. 'All users checking out as guests'",
  "timeToFix": "Estimated time, e.g. '15 minutes'",
  "preventionTip": "One sentence tip to prevent this class of bug in future, or null"
}

ERROR DETAILS
Title:       ${errorTitle}
Level:       ${errorLevel}
Culprit:     ${culprit}
Environment: ${environment}

STACK TRACE
${stackStr}

CODE CONTEXT (>>> = error line)
${codeStr}

GIT BLAME
${blameStr}

RECENT DIFF
${diffStr}

Respond ONLY with the JSON object. No markdown, no explanation outside the JSON.`

  const message = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1500,
    system: `You are FixRadar, an expert software engineer who analyses production errors.
Be specific, practical, and direct. Always respond with valid JSON only.`,
    messages: [{ role: 'user', content: prompt }],
  })

  const raw = message.content[0].text
  try {
    const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    return JSON.parse(cleaned)
  } catch {
    return {
      explanation: raw,
      rootCause: 'See explanation above',
      suggestedFix: 'Manual investigation required',
      fixCode: null,
      severityScore: scoreSeverity(errorLevel),
      affectedUsers: 'Unknown',
      timeToFix: 'Unknown',
      preventionTip: null,
    }
  }
}

export function scoreSeverity(level) {
  const scores = { fatal: 10, error: 7, warning: 4, info: 2, debug: 1 }
  return scores[level?.toLowerCase()] || 5
}
