import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SQL, and, desc, eq } from 'drizzle-orm';

import { DatabaseService } from '../../db/database.service';
import {
  agentActionAuditLogs,
  agentContextEntries,
  invoiceDrafts,
  invoices,
  leads,
  supportTickets,
} from '../../db/schema';
import { CreateInvoiceDraftActionDto } from './dto/create-invoice-draft-action.dto';
import { CreateLeadActionDto } from './dto/create-lead-action.dto';
import { CreateTicketActionDto } from './dto/create-ticket-action.dto';
import { IssueInvoiceActionDto } from './dto/issue-invoice-action.dto';
import { UpsertAgentContextDto } from './dto/upsert-agent-context.dto';
import { ValidateInvoiceActionDto } from './dto/validate-invoice-action.dto';

interface ActionMeta {
  tenantId: string;
  correlationId: string;
  agentKey: string;
}

@Injectable()
export class AgentActionsService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly configService: ConfigService,
  ) {}

  async createLead(meta: ActionMeta, input: CreateLeadActionDto) {
    const [record] = await this.databaseService.db
      .insert(leads)
      .values({
        tenantId: meta.tenantId,
        correlationId: meta.correlationId,
        status: 'new',
        source: input.source,
        name: input.name,
        company: input.company,
        contactChannel: input.contactChannel,
        email: input.email,
        phone: input.phone,
        message: input.message,
        budgetHint: input.budgetHint,
      })
      .returning();

    if (!record) {
      throw new Error('create_lead failed');
    }

    await this.writeAudit({
      ...meta,
      actionName: 'create_lead',
      status: 'ok',
      input,
      output: record,
    });

    return record;
  }

  async createTicket(meta: ActionMeta, input: CreateTicketActionDto) {
    const [record] = await this.databaseService.db
      .insert(supportTickets)
      .values({
        tenantId: meta.tenantId,
        correlationId: meta.correlationId,
        leadId: input.leadId ?? null,
        title: input.title,
        description: input.description,
        priority: input.priority ?? 'normal',
        status: 'open',
        channel: input.channel ?? 'api',
        externalRef: input.externalRef ?? null,
        requesterName: input.requesterName ?? null,
        requesterEmail: input.requesterEmail ?? null,
      })
      .returning();

    if (!record) {
      throw new Error('create_ticket failed');
    }

    await this.writeAudit({
      ...meta,
      actionName: 'create_ticket',
      status: 'ok',
      input,
      output: record,
    });

    return record;
  }

  async createInvoiceDraft(meta: ActionMeta, input: CreateInvoiceDraftActionDto) {
    const lineItems = input.lineItems.map((item) => ({
      description: item.description,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.quantity * item.unitPriceCents,
    }));

    const subtotalCents = lineItems.reduce((sum, item) => sum + item.lineTotalCents, 0);
    const taxCents = input.taxCents ?? 0;
    const totalCents = subtotalCents + taxCents;

    const [record] = await this.databaseService.db
      .insert(invoiceDrafts)
      .values({
        tenantId: meta.tenantId,
        correlationId: meta.correlationId,
        leadId: input.leadId ?? null,
        status: 'draft',
        customerName: input.customerName,
        customerEmail: input.customerEmail ?? null,
        customerTaxId: input.customerTaxId ?? null,
        currency: (input.currency ?? 'USD').toUpperCase(),
        lineItemsJson: lineItems,
        subtotalCents,
        taxCents,
        totalCents,
        notes: input.notes ?? null,
      })
      .returning();

    if (!record) {
      throw new Error('create_invoice_draft failed');
    }

    await this.writeAudit({
      ...meta,
      actionName: 'create_invoice_draft',
      status: 'ok',
      input,
      output: record,
    });

    return record;
  }

  async validateInvoice(meta: ActionMeta, input: ValidateInvoiceActionDto) {
    const draft = await this.databaseService.db.query.invoiceDrafts.findFirst({
      where: and(eq(invoiceDrafts.tenantId, meta.tenantId), eq(invoiceDrafts.id, input.draftId)),
    });

    if (!draft) {
      throw new NotFoundException(`Invoice draft ${input.draftId} not found`);
    }

    const issues: string[] = [];
    const lineItems = Array.isArray(draft.lineItemsJson)
      ? (draft.lineItemsJson as Array<Record<string, unknown>>)
      : [];

    if (lineItems.length === 0) {
      issues.push('Invoice draft has no line items');
    }

    if (draft.totalCents <= 0) {
      issues.push('Invoice total must be greater than zero');
    }

    if (!draft.customerName.trim()) {
      issues.push('Customer name is required');
    }

    const status = issues.length === 0 ? 'validated' : 'validation_failed';

    await this.databaseService.db
      .update(invoiceDrafts)
      .set({
        status,
        validationIssuesJson: issues,
        updatedAt: new Date(),
      })
      .where(eq(invoiceDrafts.id, draft.id));

    const output = {
      draftId: draft.id,
      status,
      valid: issues.length === 0,
      issues,
    };

    await this.writeAudit({
      ...meta,
      actionName: 'validate_invoice',
      status: output.valid ? 'ok' : 'error',
      input,
      output,
      error: output.valid ? null : { issues },
    });

    return output;
  }

  async issueInvoice(meta: ActionMeta, input: IssueInvoiceActionDto) {
    const validation = await this.validateInvoice(meta, { draftId: input.draftId });
    if (!validation.valid) {
      throw new Error(`Cannot issue invoice: ${validation.issues.join('; ')}`);
    }

    const draft = await this.databaseService.db.query.invoiceDrafts.findFirst({
      where: and(eq(invoiceDrafts.tenantId, meta.tenantId), eq(invoiceDrafts.id, input.draftId)),
    });

    if (!draft) {
      throw new NotFoundException(`Invoice draft ${input.draftId} not found`);
    }

    const invoiceNumber = this.buildInvoiceNumber();
    const [invoice] = await this.databaseService.db
      .insert(invoices)
      .values({
        tenantId: meta.tenantId,
        correlationId: meta.correlationId,
        draftId: draft.id,
        invoiceNumber,
        status: 'issued',
        customerName: draft.customerName,
        customerEmail: draft.customerEmail,
        customerTaxId: draft.customerTaxId,
        currency: draft.currency,
        lineItemsJson: draft.lineItemsJson,
        subtotalCents: draft.subtotalCents,
        taxCents: draft.taxCents,
        totalCents: draft.totalCents,
        issuedAt: new Date(),
      })
      .returning();

    if (!invoice) {
      throw new Error('issue_invoice failed');
    }

    await this.databaseService.db
      .update(invoiceDrafts)
      .set({
        status: 'issued',
        issuedInvoiceId: invoice.id,
        updatedAt: new Date(),
      })
      .where(eq(invoiceDrafts.id, draft.id));

    await this.writeAudit({
      ...meta,
      actionName: 'issue_invoice',
      status: 'ok',
      input,
      output: {
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        draftId: draft.id,
      },
    });

    return invoice;
  }

  async runHealthCheck(meta: ActionMeta) {
    const checks: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      env: this.configService.get<string>('NODE_ENV') ?? 'unknown',
      api: {
        ok: true,
      },
      db: {
        ok: false,
      },
      openclawGateway: {
        ok: false,
      },
    };

    try {
      await this.databaseService.pool.query('select 1 as ok');
      checks.db = { ok: true };
    } catch (error) {
      checks.db = {
        ok: false,
        error: this.serializeError(error),
      };
    }

    const healthUrl =
      this.configService.get<string>('OPENCLAW_GATEWAY_HEALTH_URL') ??
      'http://127.0.0.1:18789/health';

    try {
      const response = await fetch(healthUrl, {
        method: 'GET',
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(2000),
      });
      checks.openclawGateway = {
        ok: response.ok,
        status: response.status,
      };
    } catch (error) {
      checks.openclawGateway = {
        ok: false,
        error: this.serializeError(error),
      };
    }

    const ok =
      Boolean((checks.api as { ok: boolean }).ok) &&
      Boolean((checks.db as { ok: boolean }).ok) &&
      Boolean((checks.openclawGateway as { ok: boolean }).ok);

    const output = { ok, checks };

    await this.writeAudit({
      ...meta,
      actionName: 'run_health_check',
      status: ok ? 'ok' : 'error',
      input: {},
      output,
      error: ok ? null : { checks },
    });

    return output;
  }

  async upsertContext(
    meta: ActionMeta,
    agentKey: string,
    contextKey: string,
    input: UpsertAgentContextDto,
  ) {
    const [record] = await this.databaseService.db
      .insert(agentContextEntries)
      .values({
        tenantId: meta.tenantId,
        agentKey,
        contextKey,
        contextValue: input.value,
        metadataJson: input.metadata ?? {},
      })
      .onConflictDoUpdate({
        target: [
          agentContextEntries.tenantId,
          agentContextEntries.agentKey,
          agentContextEntries.contextKey,
        ],
        set: {
          contextValue: input.value,
          metadataJson: input.metadata ?? {},
          updatedAt: new Date(),
        },
      })
      .returning();

    if (!record) {
      throw new Error('context upsert failed');
    }

    await this.writeAudit({
      ...meta,
      actionName: 'context_upsert',
      status: 'ok',
      input: { agentKey, contextKey, value: input.value },
      output: record,
    });

    return record;
  }

  async getContext(meta: ActionMeta, agentKey: string, contextKey: string) {
    const record = await this.databaseService.db.query.agentContextEntries.findFirst({
      where: and(
        eq(agentContextEntries.tenantId, meta.tenantId),
        eq(agentContextEntries.agentKey, agentKey),
        eq(agentContextEntries.contextKey, contextKey),
      ),
    });

    if (!record) {
      throw new NotFoundException(`Context ${agentKey}/${contextKey} not found`);
    }

    return record;
  }

  async deleteContext(meta: ActionMeta, agentKey: string, contextKey: string) {
    const [record] = await this.databaseService.db
      .delete(agentContextEntries)
      .where(
        and(
          eq(agentContextEntries.tenantId, meta.tenantId),
          eq(agentContextEntries.agentKey, agentKey),
          eq(agentContextEntries.contextKey, contextKey),
        ),
      )
      .returning();

    await this.writeAudit({
      ...meta,
      actionName: 'context_delete',
      status: record ? 'ok' : 'error',
      input: { agentKey, contextKey },
      output: record ?? null,
      error: record ? null : { message: 'Context not found' },
    });

    if (!record) {
      throw new NotFoundException(`Context ${agentKey}/${contextKey} not found`);
    }

    return { deleted: true, id: record.id };
  }

  async listAuditLog(
    meta: ActionMeta,
    params: { agentKey?: string; actionName?: string; limit?: number },
  ) {
    const whereParts: SQL<unknown>[] = [eq(agentActionAuditLogs.tenantId, meta.tenantId)];
    if (params.agentKey) {
      whereParts.push(eq(agentActionAuditLogs.agentKey, params.agentKey));
    }
    if (params.actionName) {
      whereParts.push(eq(agentActionAuditLogs.actionName, params.actionName));
    }

    const whereClause =
      whereParts.length === 1
        ? whereParts[0]
        : and(...whereParts);

    return this.databaseService.db.query.agentActionAuditLogs.findMany({
      where: whereClause,
      orderBy: [desc(agentActionAuditLogs.createdAt)],
      limit: params.limit ?? 100,
    });
  }

  private async writeAudit(params: {
    tenantId: string;
    correlationId: string;
    agentKey: string;
    actionName: string;
    status: 'ok' | 'error';
    input: unknown;
    output?: unknown;
    error?: unknown;
  }) {
    await this.databaseService.db.insert(agentActionAuditLogs).values({
      tenantId: params.tenantId,
      correlationId: params.correlationId,
      agentKey: params.agentKey,
      actionName: params.actionName,
      status: params.status,
      inputJson: this.toJsonRecord(params.input),
      outputJson: this.toJsonRecord(params.output ?? {}),
      errorJson: params.error ? this.toJsonRecord(params.error) : null,
    });
  }

  private toJsonRecord(value: unknown): Record<string, unknown> {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }
    return { value };
  }

  private buildInvoiceNumber() {
    const now = new Date();
    const y = now.getUTCFullYear();
    const m = String(now.getUTCMonth() + 1).padStart(2, '0');
    const d = String(now.getUTCDate()).padStart(2, '0');
    const rand = Math.floor(Math.random() * 90000 + 10000);
    return `ZST-${y}${m}${d}-${rand}`;
  }

  private serializeError(error: unknown): Record<string, unknown> {
    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
      };
    }
    return {
      message: String(error),
    };
  }
}
