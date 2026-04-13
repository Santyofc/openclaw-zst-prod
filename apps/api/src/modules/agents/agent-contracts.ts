import { ZodSchema } from 'zod';

export interface AgentTaskInput<TPayload extends Record<string, unknown> = Record<string, unknown>> {
  taskId: string;
  tenantId: string;
  correlationId: string;
  leadId?: string;
  payload: TPayload;
}

export interface AgentExecutionDefinition<
  TPayload extends Record<string, unknown> = Record<string, unknown>,
  TOutput extends Record<string, unknown> = Record<string, unknown>,
> {
  agentKey: string;
  promptKey: string;
  promptVersion: string;
  systemPrompt: string;
  userPrompt: string;
  schema: ZodSchema<TOutput>;
  mockFactory?: (payload: TPayload) => TOutput;
}

export interface AgentTaskResult<TOutput extends Record<string, unknown> = Record<string, unknown>> {
  status: 'completed' | 'failed';
  output?: TOutput;
  error?: Record<string, unknown>;
  provider?: string;
  model?: string;
  promptKey: string;
  promptVersion: string;
  latencyMs?: number;
}

export interface AgentExecutor<
  TPayload extends Record<string, unknown> = Record<string, unknown>,
  TOutput extends Record<string, unknown> = Record<string, unknown>,
> {
  readonly agentKey: string;
  readonly promptKey: string;
  readonly promptVersion: string;

  buildExecutionDefinition(
    input: AgentTaskInput<TPayload>,
  ): AgentExecutionDefinition<TPayload, TOutput>;
  execute(input: AgentTaskInput<TPayload>): Promise<AgentTaskResult<TOutput>>;
}
