import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';

import { AGENT_TASK_QUEUE } from '../agents/agents.constants';

@Module({
  imports: [
    BullModule.registerQueue({
      name: AGENT_TASK_QUEUE,
    }),
  ],
  exports: [BullModule],
})
export class JobsModule {}
