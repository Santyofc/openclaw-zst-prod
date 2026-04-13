import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';

import { AGENT_TASK_QUEUE } from '../agents/agents.constants';
import { OrchestrationService } from '../orchestration/orchestration.service';

@Processor(AGENT_TASK_QUEUE)
export class AgentTaskProcessor extends WorkerHost {
  private readonly logger = new Logger(AgentTaskProcessor.name);

  constructor(private readonly orchestrationService: OrchestrationService) {
    super();
  }

  async process(job: Job<{ taskId: string }>) {
    return this.orchestrationService.executeTask(job.data.taskId, job.attemptsMade + 1);
  }

  @OnWorkerEvent('failed')
  async onFailed(job: Job<{ taskId: string }> | undefined, error: Error) {
    if (!job) {
      return;
    }
    const maxAttempts = Number(job.opts.attempts ?? 1);
    await this.orchestrationService.markTaskFailure(
      job.data.taskId,
      error,
      job.attemptsMade,
      maxAttempts,
    );
    this.logger.error(`Task ${job.data.taskId} failed on attempt ${job.attemptsMade}: ${error.message}`);
  }
}
