# 🛰️ FixRadar

**FixRadar** is an AI-powered production error intelligence platform. Connect it to your GitHub repo and Sentry, and every time an error hits production, FixRadar automatically:

1. **Traces the exact line of code** that caused the error using the stack trace
2. **Runs `git blame`** on that line to find the commit and developer who introduced it
3. **Fetches the commit diff** to understand what changed
4. **Sends everything to Claude AI** (Anthropic) for deep analysis
5. **Delivers a complete report** — root cause, plain-English explanation, exact fix code, severity score, and estimated fix time — to your dashboard and Slack

> No more digging through logs manually. Paste your repo name, repo owner, and GitHub token — FixRadar reads your codebase to tell you exactly what broke, why, and how to fix it.

---

## 🚀 How It Works

```
Sentry Error Triggered
        │
        ▼
FixRadar Webhook receives the error + stack trace
        │
        ▼
GitHub API  ──►  Fetches the exact file & line of code
        │         Runs git blame → finds the commit & author
        │         Fetches the commit diff
        ▼
Claude AI   ──►  Analyses error + code context + blame + diff
        │
        ▼
Dashboard + Slack  ──►  Root cause · Fix code · Severity · Who caused it
```

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔗 **GitHub Integration** | Reads your actual source code, runs `git blame`, fetches commit diffs — just paste your repo owner, repo name, and a GitHub token |
| 🤖 **Claude AI Analysis** | Every error gets a plain-English explanation, root cause, suggested fix, and even the exact fix code |
| 📊 **Severity Scoring** | Errors are scored 1–10 (fatal = 10) so you always know what to fix first |
| 👤 **Blame Detection** | Automatically identifies which commit and developer introduced the bug, with a link to the PR |
| 🔔 **Slack Alerts** | Rich Slack notifications with severity, affected users, fix estimate, and a direct link to the full report |
| 📡 **Sentry Webhook** | Drop-in integration — point your Sentry project webhook URL at FixRadar and it works immediately |
| 🧪 **Test Mode** | Fire a fake error from the dashboard to see the full analysis pipeline without needing a real crash |
| 🔐 **Auth & Data Isolation** | Supabase Auth ensures every user's error reports are scoped to their own account |

---

## 🛠️ Setup

### Prerequisites

- Node.js ≥ 18
- A [Supabase](https://supabase.com) project
- A [Redis](https://upstash.com) instance (Upstash free tier works)
- An [Anthropic](https://console.anthropic.com) API key (for Claude AI)
- A GitHub Personal Access Token (with `repo` and `read:user` scopes)

---

### 1. Database — Supabase

Run the schema in your Supabase SQL editor:

```bash
# Open Supabase dashboard → SQL Editor and paste the contents of:
supabase/schema.sql
```

---

### 2. Backend

```bash
cd backend
cp .env.example .env
# Fill in your credentials (see Environment Variables below)
npm install
npm run dev
```

Backend runs on `http://localhost:3001`.

---

### 3. Frontend

```bash
cd frontend
cp .env.local.example .env.local
# Fill in your Supabase URL and anon key
npm install
npm run dev
```

Frontend runs on `http://localhost:3000`.

---

### 4. Connect Your GitHub Repo

In the FixRadar dashboard → **Settings**, paste:

- **Repo Owner** — e.g. `acme-corp` (your GitHub username or org)
- **Repo Name** — e.g. `my-app`
- **GitHub Token** — a Personal Access Token with `repo` scope

That's it. FixRadar will now pull real code context vs your repo whenever an error arrives.

---

### 5. Connect Sentry (optional but recommended)

In your Sentry project → **Settings → Developer Settings → Webhooks**, set the URL to:

```
https://your-fixradar-backend.com/webhooks/sentry
```

Add these custom headers in Sentry:
```
x-team-id: <your-user-id-from-fixradar>
```

Every new Sentry error will now automatically trigger a full AI analysis.

---

## 🔧 Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Claude AI key — get one at [console.anthropic.com](https://console.anthropic.com) |
| `GITHUB_TOKEN` | GitHub PAT with `repo` scope — for reading code, git blame, and commit diffs |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Supabase service role key (bypasses RLS — keep secret) |
| `REDIS_URL` | Redis connection URL (Upstash or local) — used for the job queue |
| `SLACK_BOT_TOKEN` | Slack bot token (`xoxb-...`) — for sending rich error alerts |
| `PORT` | Port for the Express server (default: `3001`) |
| `FRONTEND_URL` | Your frontend URL — used in Slack alert deep-links |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key |
| `NEXT_PUBLIC_API_URL` | URL of the backend API (default: `http://localhost:3001`) |

---

## 📁 Project Structure

```
FixRadar/
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   │   ├── webhooks.js      # Sentry webhook intake + test endpoint
│   │   │   ├── errors.js        # Error report API (list, stats, detail)
│   │   │   └── teams.js         # Team settings (repo owner, name, token)
│   │   ├── services/
│   │   │   ├── githubService.js # Git blame, code context, commit diff
│   │   │   ├── claudeService.js # AI analysis via Anthropic Claude
│   │   │   └── slackService.js  # Slack rich block kit notifications
│   │   ├── workers/
│   │   │   └── analysisWorker.js # BullMQ job queue — orchestrates the full pipeline
│   │   └── lib/
│   │       ├── db.js            # Supabase client + query helpers
│   │       └── queue.js         # Redis/BullMQ queue setup
│   └── .env.example
├── frontend/
│   └── src/app/
│       ├── page.js              # Main error dashboard
│       ├── errors/[id]/page.js  # Full error detail + AI report
│       ├── settings/page.js     # GitHub repo + Slack config
│       └── login/page.js        # Supabase auth
└── supabase/
    └── schema.sql               # DB tables, indexes, RLS policies
```

---

## 🧪 Try It Without Sentry

From the dashboard, click **"+ Trigger test error"** to fire a fake `TypeError` through the full analysis pipeline. You'll see the AI report appear within a few seconds.

---

## 📄 License

Private and proprietary.
