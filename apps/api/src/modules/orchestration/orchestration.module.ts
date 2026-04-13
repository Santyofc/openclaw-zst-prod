import { Module } from '@nestjs/common';

import { AgentsModule } from '../agents/agents.module';
import { JobsModule } from '../jobs/jobs.module';
import { AgentTaskProcessor } from '../jobs/agent-task.processor';
import { OrchestrationService } from './orchestration.service';

@Module({
  imports: [AgentsModule, JobsModule],
  providers: [OrchestrationService, AgentTaskProcessor],
  exports: [OrchestrationService],
})
export class OrchestrationModule {}
