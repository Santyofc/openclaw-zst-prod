import { Injectable, NotFoundException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';

import { DatabaseService } from '../../db/database.service';
import { agentTasks, followupPlans, leads } from '../../db/schema';
import { AuditService } from '../audit/audit.service';
import { LEAD_QUALIFIER_AGENT } from '../agents/agents.constants';
import { CreateLeadDto } from './dto/create-lead.dto';
import { OrchestrationService } from '../orchestration/orchestration.service';

@Injectable()
export class LeadsService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly auditService: AuditService,
    private readonly orchestrationService: OrchestrationService,
  ) {}

  async createLead(
    tenantId: string,
    correlationId: string,
    input: CreateLeadDto,
  ) {
    const [lead] = await this.databaseService.db
      .insert(leads)
      .values({
        tenantId,
        correlationId,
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

    if (!lead) {
      throw new Error('Lead creation failed');
    }

    await this.auditService.logLeadEvent({
      tenantId,
      correlationId,
      leadId: lead.id,
      eventType: 'lead.created',
      payload: {
        source: input.source,
        contactChannel: input.contactChannel,
      },
    });

    await this.orchestrationService.enqueueAgentTask({
      tenantId,
      correlationId,
      leadId: lead.id,
      agentKey: LEAD_QUALIFIER_AGENT,
      payload: {
        name: lead.name,
        company: lead.company ?? undefined,
        contactChannel: lead.contactChannel,
        message: lead.message,
        budgetHint: lead.budgetHint ?? undefined,
        source: lead.source,
      },
    });

    return this.getLead(tenantId, lead.id);
  }

  async listLeads(tenantId: string) {
    return this.databaseService.db.query.leads.findMany({
      where: eq(leads.tenantId, tenantId),
      orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
      limit: 100,
    });
  }

  async getLead(tenantId: string, leadId: string) {
    const lead = await this.databaseService.db.query.leads.findFirst({
      where: and(eq(leads.tenantId, tenantId), eq(leads.id, leadId)),
    });

    if (!lead) {
      throw new NotFoundException(`Lead ${leadId} not found`);
    }

    const tasks = await this.databaseService.db.query.agentTasks.findMany({
      where: and(eq(agentTasks.tenantId, tenantId), eq(agentTasks.leadId, leadId)),
      orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
    });

    const followupPlan = await this.databaseService.db.query.followupPlans.findFirst({
      where: and(eq(followupPlans.tenantId, tenantId), eq(followupPlans.leadId, leadId)),
      orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
    });

    const leadEvents = await this.auditService.listLeadEvents(leadId);
    const qualificationTask = tasks.find((task) => task.agentKey === LEAD_QUALIFIER_AGENT) ?? null;

    return {
      ...lead,
      qualificationTask,
      followupPlan,
      tasks,
      events: leadEvents,
    };
  }
}
