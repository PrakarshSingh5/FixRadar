import { Octokit } from '@octokit/rest'

function getOctokit(token) {
  return new Octokit({ auth: token || process.env.GITHUB_TOKEN })
}

export async function fetchFileContent(owner, repo, filepath, ref = 'HEAD', token) {
  try {
    const octokit = getOctokit(token)
    const { data } = await octokit.repos.getContent({ owner, repo, path: filepath, ref })
    if (data.type !== 'file') return null
    const content = Buffer.from(data.content, 'base64').toString('utf-8')
    return { content, sha: data.sha }
  } catch (err) {
    console.warn(`Could not fetch file ${filepath}:`, err.message)
    return null
  }
}

export async function getGitBlame(owner, repo, filepath, lineNumber, token) {
  try {
    const octokit = getOctokit(token)

    const query = `
      query GitBlame($owner: String!, $repo: String!, $path: String!) {
        repository(owner: $owner, name: $repo) {
          defaultBranchRef {
            target {
              ... on Commit {
                blame(path: $path) {
                  ranges {
                    startingLine
                    endingLine
                    commit {
                      oid
                      message
                      committedDate
                      author { name email }
                      associatedPullRequests(first: 1) {
                        nodes { number title url }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    `

    const result = await octokit.graphql(query, { owner, repo, path: filepath })
    const ranges = result.repository?.defaultBranchRef?.target?.blame?.ranges || []

    const range = ranges.find(
      r => r.startingLine <= lineNumber && r.endingLine >= lineNumber
    )

    if (!range) return null

    const { commit } = range
    const pr = commit.associatedPullRequests?.nodes?.[0]

    return {
      commitSha: commit.oid,
      commitMessage: commit.message,
      commitDate: commit.committedDate,
      authorName: commit.author.name,
      authorEmail: commit.author.email,
      prNumber: pr?.number || null,
      prTitle: pr?.title || null,
      prUrl: pr?.url || null,
    }
  } catch (err) {
    console.warn(`Git blame failed for ${filepath}:${lineNumber}:`, err.message)
    return null
  }
}

export async function getCommitDiff(owner, repo, commitSha, token) {
  try {
    const octokit = getOctokit(token)
    const { data } = await octokit.repos.getCommit({ owner, repo, ref: commitSha })
    return {
      sha: data.sha,
      message: data.commit.message,
      author: data.commit.author.name,
      date: data.commit.author.date,
      files: data.files?.map(f => ({
        filename: f.filename,
        status: f.status,
        additions: f.additions,
        deletions: f.deletions,
        patch: f.patch || '',
      })) || [],
    }
  } catch (err) {
    console.warn(`Could not get commit diff ${commitSha}:`, err.message)
    return null
  }
}

export async function getCodeContext(owner, repo, filepath, lineNumber, contextLines = 15, token) {
  const file = await fetchFileContent(owner, repo, filepath, 'HEAD', token)
  if (!file) return null

  const lines = file.content.split('\n')
  const start = Math.max(0, lineNumber - contextLines - 1)
  const end = Math.min(lines.length, lineNumber + contextLines)

  return {
    lines: lines.slice(start, end).map((text, i) => ({
      number: start + i + 1,
      text,
      isErrorLine: start + i + 1 === lineNumber,
    })),
    filepath,
  }
}
