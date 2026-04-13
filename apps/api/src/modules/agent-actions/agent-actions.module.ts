import { Module } from '@nestjs/common';

import { AgentActionsController } from './agent-actions.controller';
import { AgentActionsService } from './agent-actions.service';

@Module({
  controllers: [AgentActionsController],
  providers: [AgentActionsService],
})
export class AgentActionsModule {}
