CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  key text NOT NULL,
  name text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'active',
  config_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, key)
);

CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  correlation_id text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  source text NOT NULL,
  name text NOT NULL,
  company text,
  contact_channel text NOT NULL,
  email text,
  phone text,
  message text NOT NULL,
  budget_hint text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS leads_tenant_created_idx ON leads (tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS agent_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  correlation_id text NOT NULL,
  lead_id uuid REFERENCES leads(id) ON DELETE CASCADE,
  agent_key text NOT NULL,
  queue_name text NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  input_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  output_json jsonb,
  error_json jsonb,
  prompt_key text NOT NULL,
  prompt_version text NOT NULL,
  model text,
  provider text,
  priority text NOT NULL DEFAULT 'normal',
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 3,
  enqueued_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS agent_tasks_tenant_created_idx ON agent_tasks (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS agent_tasks_lead_idx ON agent_tasks (lead_id, created_at DESC);

CREATE TABLE IF NOT EXISTS agent_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  correlation_id text NOT NULL,
  agent_task_id uuid NOT NULL REFERENCES agent_tasks(id) ON DELETE CASCADE,
  agent_id uuid REFERENCES agents(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'running',
  input_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  output_json jsonb,
  error_json jsonb,
  prompt_key text NOT NULL,
  prompt_version text NOT NULL,
  provider text,
  model text,
  latency_ms integer,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS agent_runs_task_idx ON agent_runs (agent_task_id, created_at DESC);

CREATE TABLE IF NOT EXISTS lead_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  correlation_id text NOT NULL,
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lead_events_lead_idx ON lead_events (lead_id, created_at DESC);

CREATE TABLE IF NOT EXISTS followup_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  correlation_id text NOT NULL,
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  agent_task_id uuid NOT NULL REFERENCES agent_tasks(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'draft',
  priority text NOT NULL,
  channel_recommendation text NOT NULL,
  suggested_next_message text NOT NULL,
  internal_notes text NOT NULL,
  follow_up_due_at timestamptz NOT NULL,
  raw_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS followup_plans_lead_idx ON followup_plans (lead_id, created_at DESC);

INSERT INTO agents (tenant_id, key, name, description)
VALUES
  ('zona-sur-tech', 'lead_qualifier', 'Lead Qualifier', 'Scores and classifies inbound leads'),
  ('zona-sur-tech', 'followup_planner', 'Follow-up Planner', 'Drafts follow-up recommendations')
ON CONFLICT (tenant_id, key) DO NOTHING;

