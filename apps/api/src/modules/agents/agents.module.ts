import { Module } from '@nestjs/common';

import { AgentsController } from './agents.controller';
import { AgentRegistryService } from './agent-registry.service';
import { AgentsService } from './agents.service';
import { FollowupPlannerExecutor } from './executors/followup-planner.executor';
import { LeadQualifierExecutor } from './executors/lead-qualifier.executor';

@Module({
  controllers: [AgentsController],
  providers: [
    AgentsService,
    AgentRegistryService,
    LeadQualifierExecutor,
    FollowupPlannerExecutor,
  ],
  exports: [AgentRegistryService],
})
export class AgentsModule {}

