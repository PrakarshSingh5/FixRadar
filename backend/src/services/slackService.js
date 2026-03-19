export async function sendSlackAlert({ channel = '#engineering', report, dashboardUrl }) {
  if (!process.env.SLACK_BOT_TOKEN) {
    console.log('No SLACK_BOT_TOKEN — skipping Slack notification')
    return
  }

  const emoji = report.severity_score >= 8 ? '🔴' : report.severity_score >= 5 ? '🟡' : '🟢'
  const level = (report.level || 'error').toUpperCase()

  const blocks = [
    {
      type: 'header',
      text: { type: 'plain_text', text: `${emoji} [${level}] ${report.title}`, emoji: true },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Environment*\n${report.environment || 'production'}` },
        { type: 'mrkdwn', text: `*Severity*\n${report.severity_score}/10` },
        { type: 'mrkdwn', text: `*Affected users*\n${report.affected_users || 'Unknown'}` },
        { type: 'mrkdwn', text: `*Est. fix time*\n${report.time_to_fix || 'Unknown'}` },
      ],
    },
    { type: 'divider' },
    { type: 'section', text: { type: 'mrkdwn', text: `*What happened*\n${report.explanation}` } },
    { type: 'section', text: { type: 'mrkdwn', text: `*Root cause*\n${report.root_cause}` } },
    { type: 'section', text: { type: 'mrkdwn', text: `*Suggested fix*\n${report.suggested_fix}` } },
  ]

  if (report.fix_code) {
    blocks.push({
      type: 'section',
      text: { type: 'mrkdwn', text: `*Fix code*\n\`\`\`${report.fix_code}\`\`\`` },
    })
  }

  if (report.cause_author) {
    blocks.push({
      type: 'context',
      elements: [{
        type: 'mrkdwn',
        text: `Introduced by *${report.cause_author}* · Commit \`${report.cause_commit?.substring(0, 8) || 'unknown'}\``,
      }],
    })
  }

  blocks.push({
    type: 'actions',
    elements: [
      dashboardUrl && report.id && {
        type: 'button',
        text: { type: 'plain_text', text: 'View full report', emoji: true },
        url: `${dashboardUrl}/errors/${report.id}`,
        style: 'primary',
      },
      report.pr_url && {
        type: 'button',
        text: { type: 'plain_text', text: `View PR #${report.pr_number}`, emoji: true },
        url: report.pr_url,
      },
    ].filter(Boolean),
  })

  const res = await fetch('https://slack.com/api/chat.postMessage', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.SLACK_BOT_TOKEN}`,
    },
    body: JSON.stringify({ channel, blocks, text: report.title }),
  })

  const result = await res.json()
  if (!result.ok) console.error('Slack error:', result.error)
  else console.log(`Slack alert sent to ${channel}`)
}
