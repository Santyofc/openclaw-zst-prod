import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';

import { DatabaseModule } from './db/database.module';
import { AgentsModule } from './modules/agents/agents.module';
import { AgentActionsModule } from './modules/agent-actions/agent-actions.module';
import { AuditModule } from './modules/audit/audit.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { LeadsModule } from './modules/leads/leads.module';
import { LlmModule } from './modules/llm/llm.module';
import { OpenClawModule } from './modules/openclaw/openclaw.module';
import { OrchestrationModule } from './modules/orchestration/orchestration.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        connection: {
          url: configService.getOrThrow<string>('REDIS_URL'),
        },
      }),
      inject: [ConfigService],
    }),
    DatabaseModule,
    AuditModule,
    LlmModule,
    OpenClawModule,
    AgentActionsModule,
    AgentsModule,
    JobsModule,
    OrchestrationModule,
    LeadsModule,
    DashboardModule,
  ],
})
export class AppModule {}
