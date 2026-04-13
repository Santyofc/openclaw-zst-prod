import { Injectable } from '@nestjs/common';
import { count, eq, sql } from 'drizzle-orm';

import { DatabaseService } from '../../db/database.service';
import { agentTasks, leads } from '../../db/schema';

@Injectable()
export class DashboardService {
  constructor(private readonly databaseService: DatabaseService) {}

  async getSummary(tenantId: string) {
    const [leadSummary] = await this.databaseService.db
      .select({
        totalLeads: count(leads.id),
        qualifiedLeads: sql<number>`count(case when ${leads.status} = 'qualified' then 1 end)`,
        followupReadyLeads: sql<number>`count(case when ${leads.status} = 'followup_ready' then 1 end)`,
      })
      .from(leads)
      .where(eq(leads.tenantId, tenantId));

    const [taskSummary] = await this.databaseService.db
      .select({
        queuedTasks: sql<number>`count(case when ${agentTasks.status} in ('queued', 'retrying', 'running') then 1 end)`,
        failedTasks: sql<number>`count(case when ${agentTasks.status} = 'failed' then 1 end)`,
        completedTasks: sql<number>`count(case when ${agentTasks.status} = 'completed' then 1 end)`,
      })
      .from(agentTasks)
      .where(eq(agentTasks.tenantId, tenantId));

    return {
      leads: {
        totalLeads: Number(leadSummary?.totalLeads ?? 0),
        qualifiedLeads: Number(leadSummary?.qualifiedLeads ?? 0),
        followupReadyLeads: Number(leadSummary?.followupReadyLeads ?? 0),
      },
      tasks: {
        queuedTasks: Number(taskSummary?.queuedTasks ?? 0),
        failedTasks: Number(taskSummary?.failedTasks ?? 0),
        completedTasks: Number(taskSummary?.completedTasks ?? 0),
      },
    };
  }
}
