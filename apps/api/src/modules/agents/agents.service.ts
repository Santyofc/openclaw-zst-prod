import { Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';

import { DatabaseService } from '../../db/database.service';
import { agentTasks } from '../../db/schema';

@Injectable()
export class AgentsService {
  constructor(private readonly databaseService: DatabaseService) {}

  async listTasks(tenantId: string) {
    return this.databaseService.db.query.agentTasks.findMany({
      where: eq(agentTasks.tenantId, tenantId),
      orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
      limit: 100,
    });
  }

  async getTask(tenantId: string, taskId: string) {
    return this.databaseService.db.query.agentTasks.findFirst({
      where: and(eq(agentTasks.tenantId, tenantId), eq(agentTasks.id, taskId)),
      with: {
        lead: true,
      },
    });
  }
}
