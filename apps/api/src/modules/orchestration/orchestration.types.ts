export interface EnqueueAgentTaskInput {
  tenantId: string;
  correlationId: string;
  leadId: string;
  agentKey: string;
  payload: Record<string, unknown>;
}

