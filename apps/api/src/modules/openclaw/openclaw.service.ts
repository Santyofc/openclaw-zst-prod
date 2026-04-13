import { promisify } from 'node:util';
import { execFile as execFileCallback } from 'node:child_process';

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';

import {
  AgentExecutionDefinition,
  AgentExecutor,
  AgentTaskInput,
  AgentTaskResult,
} from '../agents/agent-contracts';
import {
  OpenClawExecutionOutcome,
  OpenClawInvocationRequest,
  OpenClawNormalizedResponse,
} from './openclaw.types';
import { OPENCLAW_EXECUTION_TARGETS } from './openclaw.mappings';

const execFile = promisify(execFileCallback);

@Injectable()
export class OpenClawService {
  private readonly logger = new Logger(OpenClawService.name);

  constructor(private readonly configService: ConfigService) {}

  async executeWithFallback<
    TPayload extends Record<string, unknown>,
    TOutput extends Record<string, unknown>,
  >(
    executor: AgentExecutor<TPayload, TOutput>,
    input: AgentTaskInput<TPayload>,
  ): Promise<OpenClawExecutionOutcome<TOutput>> {
    if (!this.isEnabled()) {
      return {
        result: await executor.execute(input),
        engine: 'inline',
      };
    }

    try {
      const definition = executor.buildExecutionDefinition(input);
      const response = await this.executeViaOpenClaw<TPayload, TOutput>(
        definition,
        input,
      );

      return {
        engine: 'openclaw',
        result: {
          status: 'completed',
          output: response.output,
          provider: response.provider,
          model: response.model,
          promptKey: definition.promptKey,
          promptVersion: definition.promptVersion,
          latencyMs: response.latencyMs,
        },
      };
    } catch (error) {
      this.logger.warn(
        `OpenClaw execution failed for ${executor.agentKey}; falling back to inline executor: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
      return {
        result: await executor.execute(input),
        engine: 'inline',
        fallbackReason: this.serializeError(error),
      };
    }
  }

  isEnabled() {
    const mode = this.configService.get<string>('OPENCLAW_MODE');
    return mode === 'cli' || mode === 'http';
  }

  async probe() {
    if (!this.isEnabled()) {
      return {
        ok: false,
        mode: this.configService.get<string>('OPENCLAW_MODE') ?? 'disabled',
        reason: 'OPENCLAW_MODE is not enabled',
      };
    }

    const probeAgentId =
      this.configService.get<string>('OPENCLAW_PROBE_AGENT_ID') ?? 'ops';
    const definition: AgentExecutionDefinition<Record<string, unknown>, { ok: boolean }> =
      {
        agentKey: probeAgentId,
        promptKey: 'openClawProbe',
        promptVersion: 'v1',
        systemPrompt:
          'Return valid JSON only. Do not include markdown fences or extra narration.',
        userPrompt:
          'Reply with exactly this JSON object and nothing else: {"ok":true}',
        schema: z.object({
          ok: z.literal(true),
        }),
      };

    try {
      const response = await this.executeViaOpenClaw(definition, {
        taskId: 'probe-task',
        tenantId: 'probe-tenant',
        correlationId: 'probe-correlation',
        payload: {},
      });

      return {
        ok: true,
        mode: this.configService.get<string>('OPENCLAW_MODE'),
        provider: response.provider,
        model: response.model,
        latencyMs: response.latencyMs,
      };
    } catch (error) {
      return {
        ok: false,
        mode: this.configService.get<string>('OPENCLAW_MODE'),
        reason:
          error instanceof Error ? error.message : 'Unknown OpenClaw probe error',
      };
    }
  }

  private async executeViaOpenClaw<
    TPayload extends Record<string, unknown>,
    TOutput extends Record<string, unknown>,
  >(
    definition: AgentExecutionDefinition<TPayload, TOutput>,
    input: AgentTaskInput<TPayload>,
  ): Promise<OpenClawNormalizedResponse<TOutput>> {
    const request: OpenClawInvocationRequest = {
      agentKey: definition.agentKey,
      openClawAgentId: this.resolveTarget(definition.agentKey).openClawAgentId,
      openClawSubagentId: this.resolveTarget(definition.agentKey).openClawSubagentId,
      openClawFlowId: this.resolveTarget(definition.agentKey).openClawFlowId,
      taskId: input.taskId,
      tenantId: input.tenantId,
      correlationId: input.correlationId,
      promptKey: definition.promptKey,
      promptVersion: definition.promptVersion,
      systemPrompt: definition.systemPrompt,
      userPrompt: definition.userPrompt,
    };

    const mode = this.configService.get<string>('OPENCLAW_MODE');
    if (mode === 'cli') {
      return this.executeCli(definition, request);
    }
    if (mode === 'http') {
      return this.executeHttp(definition, request, input.payload);
    }

    throw new Error('OPENCLAW_MODE must be cli or http when enabled');
  }

  private async executeCli<
    TPayload extends Record<string, unknown>,
    TOutput extends Record<string, unknown>,
  >(
    definition: AgentExecutionDefinition<TPayload, TOutput>,
    request: OpenClawInvocationRequest,
  ): Promise<OpenClawNormalizedResponse<TOutput>> {
    const cliPath =
      this.configService.get<string>('OPENCLAW_CLI_PATH') ??
      '/home/ubuntu/.npm-global/bin/openclaw';
    const timeoutMs = Number(
      this.configService.get<string>('OPENCLAW_TIMEOUT_MS') ?? '30000',
    );
    const timeoutSeconds = Math.max(1, Math.ceil(timeoutMs / 1000));
    const startedAt = Date.now();

    const { stdout, stderr } = await execFile(
      cliPath,
      [
        'agent',
        '--agent',
        request.openClawAgentId,
        '--message',
        this.buildPromptEnvelope(request),
        '--json',
        '--timeout',
        String(timeoutSeconds),
      ],
      {
        cwd: '/home/ubuntu/.openclaw/workspace',
        timeout: timeoutMs,
        maxBuffer: 1024 * 1024 * 4,
      },
    );

    if (stderr.trim()) {
      this.logger.warn(`OpenClaw CLI stderr for ${request.agentKey}: ${stderr.trim()}`);
    }

    const raw = this.parseJson(stdout.trim());
    const normalizedText = this.extractStructuredContent(raw);
    const output = definition.schema.parse(this.parseJson(normalizedText));

    return {
      output,
      provider: 'openclaw-cli',
      model: this.extractModel(raw),
      latencyMs: Date.now() - startedAt,
      raw,
    };
  }

  private async executeHttp<
    TPayload extends Record<string, unknown>,
    TOutput extends Record<string, unknown>,
  >(
    definition: AgentExecutionDefinition<TPayload, TOutput>,
    request: OpenClawInvocationRequest,
    payload: TPayload,
  ): Promise<OpenClawNormalizedResponse<TOutput>> {
    const baseUrl = this.configService.getOrThrow<string>('OPENCLAW_BASE_URL');
    const timeoutMs = Number(
      this.configService.get<string>('OPENCLAW_TIMEOUT_MS') ?? '30000',
    );
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const startedAt = Date.now();

    try {
      const response = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          agent: request.openClawAgentId,
          subagent: request.openClawSubagentId,
          flow: request.openClawFlowId,
          taskId: request.taskId,
          tenantId: request.tenantId,
          correlationId: request.correlationId,
          promptKey: request.promptKey,
          promptVersion: request.promptVersion,
          systemPrompt: request.systemPrompt,
          userPrompt: request.userPrompt,
          input: payload,
          responseFormat: {
            type: 'json',
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenClaw HTTP request failed with status ${response.status}`);
      }

      const raw = (await response.json()) as unknown;
      const normalizedText = this.extractStructuredContent(raw);
      const output = definition.schema.parse(this.parseJson(normalizedText));

      return {
        output,
        provider: 'openclaw-http',
        model: this.extractModel(raw),
        latencyMs: Date.now() - startedAt,
        raw,
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  private buildPromptEnvelope(request: OpenClawInvocationRequest) {
    return [
      `You are running as the ${request.agentKey} agent for Zona Sur Tech.`,
      `OpenClaw agent id: ${request.openClawAgentId}`,
      `OpenClaw subagent id: ${request.openClawSubagentId}`,
      `OpenClaw flow id: ${request.openClawFlowId}`,
      `Prompt key: ${request.promptKey}`,
      `Prompt version: ${request.promptVersion}`,
      `Correlation id: ${request.correlationId}`,
      '',
      'System instructions:',
      request.systemPrompt,
      '',
      'User task:',
      request.userPrompt,
      '',
      'Return JSON only. Do not wrap it in markdown.',
    ].join('\n');
  }

  private parseJson(raw: string) {
    try {
      return JSON.parse(raw) as unknown;
    } catch (error) {
      throw new Error(`Failed to parse JSON response from OpenClaw: ${raw.slice(0, 300)}`);
    }
  }

  private extractStructuredContent(raw: unknown): string {
    if (typeof raw === 'string') {
      return raw;
    }
    if (raw && typeof raw === 'object') {
      const record = raw as Record<string, unknown>;
      const candidates = [
        record.output,
        record.content,
        record.text,
        record.reply,
        record.message,
        record.result,
      ];

      for (const candidate of candidates) {
        if (typeof candidate === 'string') {
          return candidate;
        }
        if (candidate && typeof candidate === 'object') {
          const nested = candidate as Record<string, unknown>;
          if (typeof nested.content === 'string') {
            return nested.content;
          }
          if (typeof nested.text === 'string') {
            return nested.text;
          }
          if (typeof nested.message === 'string') {
            return nested.message;
          }
        }
      }
    }
    throw new Error('OpenClaw response did not contain structured text output');
  }

  private extractModel(raw: unknown) {
    if (!raw || typeof raw !== 'object') {
      return 'openclaw';
    }

    const record = raw as Record<string, unknown>;
    const candidate = record.model;
    return typeof candidate === 'string' ? candidate : 'openclaw';
  }

  private serializeError(error: unknown) {
    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
      };
    }

    return {
      message: 'Unknown OpenClaw error',
    };
  }

  private resolveTarget(agentKey: string) {
    const target = OPENCLAW_EXECUTION_TARGETS[agentKey];
    if (!target) {
      return {
        businessAgentKey: agentKey,
        openClawAgentId: agentKey,
        openClawSubagentId: agentKey,
        openClawFlowId: 'default_pipeline',
        description: 'Fallback OpenClaw target generated from business agent key.',
      };
    }
    return target;
  }
}
