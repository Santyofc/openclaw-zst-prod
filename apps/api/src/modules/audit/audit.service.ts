import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import { DatabaseService } from '../../db/database.service';
import { leadEvents } from '../../db/schema';

@Injectable()
export class AuditService {
  constructor(private readonly databaseService: DatabaseService) {}

  async logLeadEvent(params: {
    tenantId: string;
    correlationId: string;
    leadId: string;
    eventType: string;
    payload: Record<string, unknown>;
  }) {
    await this.databaseService.db.insert(leadEvents).values({
      tenantId: params.tenantId,
      correlationId: params.correlationId,
      leadId: params.leadId,
      eventType: params.eventType,
      payloadJson: params.payload,
    });
  }

  async listLeadEvents(leadId: string) {
    return this.databaseService.db.query.leadEvents.findMany({
      where: eq(leadEvents.leadId, leadId),
      orderBy: (table, { desc }) => [desc(table.createdAt)],
    });
  }
}

