import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ZodError } from 'zod';

import { LlmJsonRequest, LlmJsonResponse } from './llm.types';

@Injectable()
export class LiteLlmService {
  private readonly logger = new Logger(LiteLlmService.name);

  constructor(private readonly configService: ConfigService) {}

  async completeJson<T>(request: LlmJsonRequest<T>): Promise<LlmJsonResponse<T>> {
    const mockMode = this.configService.get<string>('LLM_MOCK_MODE') === 'true';
    const model = this.configService.get<string>('LITELLM_MODEL') ?? 'mock-model';
    const provider = mockMode ? 'mock' : 'litellm';
    const startedAt = Date.now();

    if (mockMode) {
      if (!request.mockFactory) {
        throw new Error(`Mock mode is enabled but no mockFactory was provided for ${request.promptKey}`);
      }

      const data = request.schema.parse(request.mockFactory());
      return {
        data,
        model,
        provider,
        latencyMs: Date.now() - startedAt,
        raw: data,
      };
    }

    const timeoutMs = Number(this.configService.get<string>('LLM_TIMEOUT_MS') ?? '20000');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(
        `${this.configService.getOrThrow<string>('LITELLM_BASE_URL')}/chat/completions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.configService.getOrThrow<string>('LITELLM_API_KEY')}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: request.systemPrompt },
              { role: 'user', content: request.userPrompt },
            ],
            temperature: 0.2,
            response_format: { type: 'json_object' },
          }),
        },
      );

      if (!response.ok) {
        const body = await response.text();
        this.logger.error(`LiteLLM request failed for ${request.taskId}: ${response.status} ${body}`);
        throw new Error(`LiteLLM request failed with status ${response.status}`);
      }

      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = payload.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('LiteLLM returned an empty completion');
      }

      const parsed = request.schema.parse(JSON.parse(content));
      return {
        data: parsed,
        model,
        provider,
        latencyMs: Date.now() - startedAt,
        raw: payload,
      };
    } catch (error) {
      if (error instanceof ZodError) {
        this.logger.error(`LLM schema validation failed for ${request.taskId}: ${error.message}`);
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
}

