import { ConfigService } from '@nestjs/config';

import { AgentExecutor } from '../agents/agent-contracts';
import { OpenClawService } from './openclaw.service';

describe('OpenClawService', () => {
  it('stays disabled when OPENCLAW_MODE is unset', () => {
    const configService = {
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as ConfigService;

    const service = new OpenClawService(configService);

    expect(service.isEnabled()).toBe(false);
  });

  it('uses inline executor when OpenClaw is disabled', async () => {
    const configService = {
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as ConfigService;

    const service = new OpenClawService(configService);
    const executor: AgentExecutor<any, any> = {
      agentKey: 'lead_qualifier',
      promptKey: 'leadQualifier',
      promptVersion: 'v1',
      buildExecutionDefinition: jest.fn(),
      execute: jest.fn().mockResolvedValue({
        status: 'completed',
        output: { ok: true },
        promptKey: 'leadQualifier',
        promptVersion: 'v1',
      }),
    };

    const outcome = await service.executeWithFallback(executor, {
      taskId: 'task-1',
      tenantId: 'tenant-1',
      correlationId: 'corr-1',
      payload: { foo: 'bar' },
    });

    expect(outcome.engine).toBe('inline');
    expect(outcome.result.output).toEqual({ ok: true });
  });
});
