CREATE TABLE IF NOT EXISTS support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  correlation_id text NOT NULL,
  lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text NOT NULL,
  priority text NOT NULL DEFAULT 'normal',
  status text NOT NULL DEFAULT 'open',
  channel text NOT NULL DEFAULT 'api',
  external_ref text,
  requester_name text,
  requester_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS support_tickets_tenant_created_idx
  ON support_tickets (tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS invoice_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  correlation_id text NOT NULL,
  lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'draft',
  customer_name text NOT NULL,
  customer_email text,
  customer_tax_id text,
  currency text NOT NULL DEFAULT 'USD',
  line_items_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal_cents integer NOT NULL DEFAULT 0,
  tax_cents integer NOT NULL DEFAULT 0,
  total_cents integer NOT NULL DEFAULT 0,
  validation_issues_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  issued_invoice_id uuid,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS invoice_drafts_tenant_created_idx
  ON invoice_drafts (tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  correlation_id text NOT NULL,
  draft_id uuid REFERENCES invoice_drafts(id) ON DELETE SET NULL,
  invoice_number text NOT NULL,
  status text NOT NULL DEFAULT 'issued',
  customer_name text NOT NULL,
  customer_email text,
  customer_tax_id text,
  currency text NOT NULL DEFAULT 'USD',
  line_items_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal_cents integer NOT NULL DEFAULT 0,
  tax_cents integer NOT NULL DEFAULT 0,
  total_cents integer NOT NULL DEFAULT 0,
  issued_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, invoice_number)
);

CREATE INDEX IF NOT EXISTS invoices_tenant_created_idx
  ON invoices (tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS agent_context_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  agent_key text NOT NULL,
  context_key text NOT NULL,
  context_value jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, agent_key, context_key)
);

CREATE INDEX IF NOT EXISTS agent_context_entries_tenant_updated_idx
  ON agent_context_entries (tenant_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS agent_action_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  correlation_id text NOT NULL,
  agent_key text NOT NULL,
  action_name text NOT NULL,
  status text NOT NULL,
  input_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  output_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  error_json jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS agent_action_audit_logs_tenant_created_idx
  ON agent_action_audit_logs (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS agent_action_audit_logs_tenant_agent_created_idx
  ON agent_action_audit_logs (tenant_id, agent_key, created_at DESC);
