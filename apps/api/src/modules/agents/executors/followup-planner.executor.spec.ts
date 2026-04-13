import { LiteLlmService } from '../../llm/litellm.service';
import { FollowupPlannerExecutor } from './followup-planner.executor';

describe('FollowupPlannerExecutor', () => {
  it('returns a deterministic follow-up plan in mock mode', async () => {
    const service = {
      completeJson: jest.fn().mockResolvedValue({
        data: {
          suggested_next_message: 'Hello, we reviewed your request.',
          channel_recommendation: 'email',
          priority: 'high',
          follow_up_due_date: new Date().toISOString(),
          internal_notes: 'Prioritize this lead.',
        },
        provider: 'mock',
        model: 'mock-model',
        latencyMs: 1,
      }),
    } as unknown as LiteLlmService;

    const executor = new FollowupPlannerExecutor(service);
    const result = await executor.execute({
      taskId: 'task-2',
      tenantId: 'tenant-1',
      correlationId: 'corr-1',
      payload: {
        qualification: {
          urgency: 'high',
        },
        lead: {
          name: 'Mariana',
          contactChannel: 'email',
          source: 'website',
        },
      },
    });

    expect(result.status).toBe('completed');
    expect(result.output?.channel_recommendation).toBe('email');
    expect(result.promptVersion).toBe('v1');
  });
});
