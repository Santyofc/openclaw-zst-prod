import { ZodSchema } from 'zod';

export interface LlmJsonRequest<T> {
  taskId: string;
  promptKey: string;
  promptVersion: string;
  systemPrompt: string;
  userPrompt: string;
  schema: ZodSchema<T>;
  mockFactory?: () => T;
}

export interface LlmJsonResponse<T> {
  data: T;
  model: string;
  provider: string;
  latencyMs: number;
  raw: unknown;
}

