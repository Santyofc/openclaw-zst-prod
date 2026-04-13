import { LiteLlmService } from '../../llm/litellm.service';
import { LeadQualifierExecutor } from './lead-qualifier.executor';

describe('LeadQualifierExecutor', () => {
  it('returns a deterministic qualification in mock mode', async () => {
    const service = {
      completeJson: jest.fn().mockResolvedValue({
        data: {
          intent: 'proposal',
          urgency: 'high',
          budget_fit: 'medium',
          service_fit: 'high',
          score: 92,
          next_best_action: 'Call the lead and confirm discovery scope today.',
          short_summary: 'High-intent lead.',
        },
        provider: 'mock',
        model: 'mock-model',
        latencyMs: 1,
      }),
    } as unknown as LiteLlmService;

    const executor = new LeadQualifierExecutor(service);
    const result = await executor.execute({
      taskId: 'task-1',
      tenantId: 'tenant-1',
      correlationId: 'corr-1',
      payload: {
        name: 'Luis',
        contactChannel: 'phone',
        message: 'Need an urgent proposal for automation.',
        source: 'website',
      },
    });

    expect(result.status).toBe('completed');
    expect(result.output?.intent).toBe('proposal');
    expect(result.promptVersion).toBe('v1');
  });
});

