import { relations } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
};

export const agents = pgTable(
  'agents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    key: varchar('key', { length: 120 }).notNull(),
    name: varchar('name', { length: 160 }).notNull(),
    description: text('description'),
    status: varchar('status', { length: 40 }).notNull().default('active'),
    configJson: jsonb('config_json').$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps,
  },
  (table) => ({
    tenantKeyIdx: index('agents_tenant_key_idx').on(table.tenantId, table.key),
  }),
);

export const leads = pgTable(
  'leads',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    correlationId: varchar('correlation_id', { length: 120 }).notNull(),
    status: varchar('status', { length: 40 }).notNull().default('new'),
    source: varchar('source', { length: 80 }).notNull(),
    name: varchar('name', { length: 160 }).notNull(),
    company: varchar('company', { length: 160 }),
    contactChannel: varchar('contact_channel', { length: 80 }).notNull(),
    email: varchar('email', { length: 160 }),
    phone: varchar('phone', { length: 40 }),
    message: text('message').notNull(),
    budgetHint: text('budget_hint'),
    ...timestamps,
  },
  (table) => ({
    tenantCreatedIdx: index('leads_tenant_created_idx').on(table.tenantId, table.createdAt),
  }),
);

export const agentTasks = pgTable(
  'agent_tasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    correlationId: varchar('correlation_id', { length: 120 }).notNull(),
    leadId: uuid('lead_id').references(() => leads.id, { onDelete: 'cascade' }),
    agentKey: varchar('agent_key', { length: 120 }).notNull(),
    queueName: varchar('queue_name', { length: 120 }).notNull(),
    status: varchar('status', { length: 40 }).notNull().default('queued'),
    inputJson: jsonb('input_json').$type<Record<string, unknown>>().notNull().default({}),
    outputJson: jsonb('output_json').$type<Record<string, unknown> | null>(),
    errorJson: jsonb('error_json').$type<Record<string, unknown> | null>(),
    promptKey: varchar('prompt_key', { length: 120 }).notNull(),
    promptVersion: varchar('prompt_version', { length: 40 }).notNull(),
    model: varchar('model', { length: 120 }),
    provider: varchar('provider', { length: 120 }),
    priority: varchar('priority', { length: 40 }).notNull().default('normal'),
    attempts: integer('attempts').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull().default(3),
    enqueuedAt: timestamp('enqueued_at', { withTimezone: true }),
    startedAt: timestamp('started_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => ({
    tenantCreatedIdx: index('agent_tasks_tenant_created_idx').on(table.tenantId, table.createdAt),
    leadCreatedIdx: index('agent_tasks_lead_idx').on(table.leadId, table.createdAt),
  }),
);

export const agentRuns = pgTable(
  'agent_runs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    correlationId: varchar('correlation_id', { length: 120 }).notNull(),
    agentTaskId: uuid('agent_task_id')
      .notNull()
      .references(() => agentTasks.id, { onDelete: 'cascade' }),
    agentId: uuid('agent_id').references(() => agents.id, { onDelete: 'set null' }),
    status: varchar('status', { length: 40 }).notNull().default('running'),
    inputJson: jsonb('input_json').$type<Record<string, unknown>>().notNull().default({}),
    outputJson: jsonb('output_json').$type<Record<string, unknown> | null>(),
    errorJson: jsonb('error_json').$type<Record<string, unknown> | null>(),
    promptKey: varchar('prompt_key', { length: 120 }).notNull(),
    promptVersion: varchar('prompt_version', { length: 40 }).notNull(),
    provider: varchar('provider', { length: 120 }),
    model: varchar('model', { length: 120 }),
    latencyMs: integer('latency_ms'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    taskCreatedIdx: index('agent_runs_task_idx').on(table.agentTaskId, table.createdAt),
  }),
);

export const leadEvents = pgTable(
  'lead_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    correlationId: varchar('correlation_id', { length: 120 }).notNull(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    eventType: varchar('event_type', { length: 120 }).notNull(),
    payloadJson: jsonb('payload_json').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    leadCreatedIdx: index('lead_events_lead_idx').on(table.leadId, table.createdAt),
  }),
);

export const followupPlans = pgTable(
  'followup_plans',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    correlationId: varchar('correlation_id', { length: 120 }).notNull(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    agentTaskId: uuid('agent_task_id')
      .notNull()
      .references(() => agentTasks.id, { onDelete: 'cascade' }),
    status: varchar('status', { length: 40 }).notNull().default('draft'),
    priority: varchar('priority', { length: 40 }).notNull(),
    channelRecommendation: varchar('channel_recommendation', { length: 80 }).notNull(),
    suggestedNextMessage: text('suggested_next_message').notNull(),
    internalNotes: text('internal_notes').notNull(),
    followUpDueAt: timestamp('follow_up_due_at', { withTimezone: true }).notNull(),
    rawJson: jsonb('raw_json').$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps,
  },
  (table) => ({
    leadCreatedIdx: index('followup_plans_lead_idx').on(table.leadId, table.createdAt),
  }),
);

export const supportTickets = pgTable(
  'support_tickets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    correlationId: varchar('correlation_id', { length: 120 }).notNull(),
    leadId: uuid('lead_id').references(() => leads.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 160 }).notNull(),
    description: text('description').notNull(),
    priority: varchar('priority', { length: 40 }).notNull().default('normal'),
    status: varchar('status', { length: 40 }).notNull().default('open'),
    channel: varchar('channel', { length: 80 }).notNull().default('api'),
    externalRef: varchar('external_ref', { length: 120 }),
    requesterName: varchar('requester_name', { length: 120 }),
    requesterEmail: varchar('requester_email', { length: 160 }),
    ...timestamps,
  },
  (table) => ({
    tenantCreatedIdx: index('support_tickets_tenant_created_idx').on(
      table.tenantId,
      table.createdAt,
    ),
  }),
);

export const invoiceDrafts = pgTable(
  'invoice_drafts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    correlationId: varchar('correlation_id', { length: 120 }).notNull(),
    leadId: uuid('lead_id').references(() => leads.id, { onDelete: 'set null' }),
    status: varchar('status', { length: 40 }).notNull().default('draft'),
    customerName: varchar('customer_name', { length: 160 }).notNull(),
    customerEmail: varchar('customer_email', { length: 160 }),
    customerTaxId: varchar('customer_tax_id', { length: 40 }),
    currency: varchar('currency', { length: 8 }).notNull().default('USD'),
    lineItemsJson: jsonb('line_items_json').$type<unknown[]>().notNull().default([]),
    subtotalCents: integer('subtotal_cents').notNull().default(0),
    taxCents: integer('tax_cents').notNull().default(0),
    totalCents: integer('total_cents').notNull().default(0),
    validationIssuesJson: jsonb('validation_issues_json')
      .$type<string[]>()
      .notNull()
      .default([]),
    issuedInvoiceId: uuid('issued_invoice_id'),
    notes: text('notes'),
    ...timestamps,
  },
  (table) => ({
    tenantCreatedIdx: index('invoice_drafts_tenant_created_idx').on(
      table.tenantId,
      table.createdAt,
    ),
  }),
);

export const invoices = pgTable(
  'invoices',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    correlationId: varchar('correlation_id', { length: 120 }).notNull(),
    draftId: uuid('draft_id').references(() => invoiceDrafts.id, {
      onDelete: 'set null',
    }),
    invoiceNumber: varchar('invoice_number', { length: 120 }).notNull(),
    status: varchar('status', { length: 40 }).notNull().default('issued'),
    customerName: varchar('customer_name', { length: 160 }).notNull(),
    customerEmail: varchar('customer_email', { length: 160 }),
    customerTaxId: varchar('customer_tax_id', { length: 40 }),
    currency: varchar('currency', { length: 8 }).notNull().default('USD'),
    lineItemsJson: jsonb('line_items_json').$type<unknown[]>().notNull().default([]),
    subtotalCents: integer('subtotal_cents').notNull().default(0),
    taxCents: integer('tax_cents').notNull().default(0),
    totalCents: integer('total_cents').notNull().default(0),
    issuedAt: timestamp('issued_at', { withTimezone: true }).notNull().defaultNow(),
    ...timestamps,
  },
  (table) => ({
    tenantCreatedIdx: index('invoices_tenant_created_idx').on(table.tenantId, table.createdAt),
    tenantInvoiceNumberUniqueIdx: uniqueIndex('invoices_tenant_invoice_number_uidx').on(
      table.tenantId,
      table.invoiceNumber,
    ),
  }),
);

export const agentContextEntries = pgTable(
  'agent_context_entries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    agentKey: varchar('agent_key', { length: 120 }).notNull(),
    contextKey: varchar('context_key', { length: 160 }).notNull(),
    contextValue: jsonb('context_value').$type<Record<string, unknown>>().notNull().default({}),
    metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps,
  },
  (table) => ({
    tenantAgentKeyUniqueIdx: uniqueIndex('agent_context_entries_tenant_agent_key_uidx').on(
      table.tenantId,
      table.agentKey,
      table.contextKey,
    ),
    tenantUpdatedIdx: index('agent_context_entries_tenant_updated_idx').on(
      table.tenantId,
      table.updatedAt,
    ),
  }),
);

export const agentActionAuditLogs = pgTable(
  'agent_action_audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    correlationId: varchar('correlation_id', { length: 120 }).notNull(),
    agentKey: varchar('agent_key', { length: 120 }).notNull(),
    actionName: varchar('action_name', { length: 120 }).notNull(),
    status: varchar('status', { length: 40 }).notNull(),
    inputJson: jsonb('input_json').$type<Record<string, unknown>>().notNull().default({}),
    outputJson: jsonb('output_json').$type<Record<string, unknown>>().notNull().default({}),
    errorJson: jsonb('error_json').$type<Record<string, unknown> | null>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tenantCreatedIdx: index('agent_action_audit_logs_tenant_created_idx').on(
      table.tenantId,
      table.createdAt,
    ),
    tenantAgentCreatedIdx: index('agent_action_audit_logs_tenant_agent_created_idx').on(
      table.tenantId,
      table.agentKey,
      table.createdAt,
    ),
  }),
);

export const leadsRelations = relations(leads, ({ many }) => ({
  tasks: many(agentTasks),
  events: many(leadEvents),
  followupPlans: many(followupPlans),
}));

export const agentTasksRelations = relations(agentTasks, ({ one, many }) => ({
  lead: one(leads, {
    fields: [agentTasks.leadId],
    references: [leads.id],
  }),
  runs: many(agentRuns),
}));

export const agentRunsRelations = relations(agentRuns, ({ one }) => ({
  task: one(agentTasks, {
    fields: [agentRuns.agentTaskId],
    references: [agentTasks.id],
  }),
  agent: one(agents, {
    fields: [agentRuns.agentId],
    references: [agents.id],
  }),
}));

export const leadEventsRelations = relations(leadEvents, ({ one }) => ({
  lead: one(leads, {
    fields: [leadEvents.leadId],
    references: [leads.id],
  }),
}));

export const followupPlansRelations = relations(followupPlans, ({ one }) => ({
  lead: one(leads, {
    fields: [followupPlans.leadId],
    references: [leads.id],
  }),
  task: one(agentTasks, {
    fields: [followupPlans.agentTaskId],
    references: [agentTasks.id],
  }),
}));

export type Lead = typeof leads.$inferSelect;
export type NewLead = typeof leads.$inferInsert;
export type AgentTask = typeof agentTasks.$inferSelect;
export type AgentRun = typeof agentRuns.$inferSelect;
export type FollowupPlan = typeof followupPlans.$inferSelect;
export type SupportTicket = typeof supportTickets.$inferSelect;
export type InvoiceDraft = typeof invoiceDrafts.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
