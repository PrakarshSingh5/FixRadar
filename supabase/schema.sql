-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Teams table
create table teams (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  slack_channel text default '#engineering',
  repo_owner text,
  repo_name text,
  github_token text,
  sentry_dsn text,
  created_at timestamp with time zone default now()
);

-- Error reports table — one row per analysed error
create table error_reports (
  id uuid default uuid_generate_v4() primary key,
  error_id text not null,
  team_id text not null default 'test-team',
  title text not null,
  level text default 'error',               -- fatal, error, warning, info
  culprit text,                             -- e.g. "src/checkout.js in processPayment"
  environment text default 'production',
  affected_file text,
  affected_line integer,
  cause_commit text,                        -- SHA of the commit that caused it
  cause_author text,                        -- name of the developer
  pr_number integer,
  pr_url text,
  explanation text,                         -- plain-English explanation from Claude
  root_cause text,                          -- one-sentence root cause
  suggested_fix text,                       -- plain-English fix description
  fix_code text,                            -- actual code change as a string
  severity_score integer default 5,        -- 1-10
  affected_users text,                      -- who is impacted
  time_to_fix text,                         -- estimated fix time
  prevention_tip text,
  raw_payload jsonb,                        -- full original webhook payload
  created_at timestamp with time zone default now()
);

-- Index for fast team queries
create index error_reports_team_id_idx on error_reports(team_id);
create index error_reports_created_at_idx on error_reports(created_at desc);
create index error_reports_severity_idx on error_reports(severity_score desc);

-- Row Level Security
alter table error_reports enable row level security;
alter table teams enable row level security;

-- Allow all operations in development (tighten in production)
create policy "Allow all for now" on error_reports for all using (true);
create policy "Allow all for now" on teams for all using (true);
