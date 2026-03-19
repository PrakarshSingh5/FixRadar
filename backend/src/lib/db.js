import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_KEY || ''
)

export async function saveReport(report) {
  const { data, error } = await supabase
    .from('error_reports')
    .insert({
      error_id: report.errorId,
      team_id: report.teamId,
      title: report.title,
      level: report.level,
      culprit: report.culprit,
      environment: report.environment,
      affected_file: report.affectedFile,
      affected_line: report.affectedLine,
      cause_commit: report.causeCommit,
      cause_author: report.causeAuthor,
      pr_number: report.prNumber,
      pr_url: report.prUrl,
      explanation: report.explanation,
      root_cause: report.rootCause,
      suggested_fix: report.suggestedFix,
      fix_code: report.fixCode,
      severity_score: report.severityScore,
      affected_users: report.affectedUsers,
      time_to_fix: report.timeToFix,
      prevention_tip: report.preventionTip,
      raw_payload: report.rawPayload,
    })
    .select()
    .single()

  if (error) throw new Error(`DB save failed: ${error.message}`)
  return data
}

export async function getTeamReports(teamId, limit = 50) {
  const { data, error } = await supabase
    .from('error_reports')
    .select('*')
    .eq('team_id', teamId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw new Error(`DB fetch failed: ${error.message}`)
  return data || []
}
