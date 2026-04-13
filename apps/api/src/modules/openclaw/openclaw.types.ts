import { AgentTaskResult } from '../agents/agent-contracts';

export interface OpenClawInvocationRequest {
  agentKey: string;
  openClawAgentId: string;
  openClawSubagentId: string;
  openClawFlowId: string;
  taskId: string;
  tenantId: string;
  correlationId: string;
  promptKey: string;
  promptVersion: string;
  systemPrompt: string;
  userPrompt: string;
}

export interface OpenClawNormalizedResponse<
  TOutput extends Record<string, unknown> = Record<string, unknown>,
> {
  output: TOutput;
  provider: string;
  model?: string;
  latencyMs: number;
  raw: unknown;
}

export interface OpenClawExecutionOutcome<
  TOutput extends Record<string, unknown> = Record<string, unknown>,
> {
  result: AgentTaskResult<TOutput>;
  engine: 'openclaw' | 'inline';
  fallbackReason?: Record<string, unknown>;
}
