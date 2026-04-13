import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import { and, eq } from 'drizzle-orm';

import { DatabaseService } from '../../db/database.service';
import { agentRuns, agentTasks, followupPlans, leads } from '../../db/schema';
import { AgentRegistryService } from '../agents/agent-registry.service';
import {
  AGENT_TASK_QUEUE,
  FOLLOWUP_PLANNER_AGENT,
  LEAD_QUALIFIER_AGENT,
} from '../agents/agents.constants';
import { AuditService } from '../audit/audit.service';
import { OpenClawService } from '../openclaw/openclaw.service';
import { EnqueueAgentTaskInput } from './orchestration.types';

@Injectable()
export class OrchestrationService {
  private readonly logger = new Logger(OrchestrationService.name);

  constructor(
    @InjectQueue(AGENT_TASK_QUEUE) private readonly agentTaskQueue: Queue,
    private readonly databaseService: DatabaseService,
    private readonly agentRegistryService: AgentRegistryService,
    private readonly auditService: AuditService,
    private readonly openClawService: OpenClawService,
  ) {}

  async enqueueAgentTask(input: EnqueueAgentTaskInput) {
    const executor = this.agentRegistryService.get(input.agentKey);

    const [task] = await this.databaseService.db
      .insert(agentTasks)
      .values({
        tenantId: input.tenantId,
        correlationId: input.correlationId,
        leadId: input.leadId,
        agentKey: input.agentKey,
        queueName: AGENT_TASK_QUEUE,
        status: 'queued',
        inputJson: input.payload,
        promptKey: executor.promptKey,
        promptVersion: executor.promptVersion,
        enqueuedAt: new Date(),
      })
      .returning();

    if (!task) {
      throw new Error(`Failed to enqueue task for agent ${input.agentKey}`);
    }

    await this.agentTaskQueue.add(
      input.agentKey,
      { taskId: task.id },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: 100,
        removeOnFail: 100,
      },
    );

    await this.auditService.logLeadEvent({
      tenantId: input.tenantId,
      correlationId: input.correlationId,
      leadId: input.leadId,
      eventType: 'agent.task.enqueued',
      payload: {
        taskId: task.id,
        agentKey: input.agentKey,
      },
    });

    return task;
  }

  async executeTask(taskId: string, attemptNumber: number) {
    const task = await this.databaseService.db.query.agentTasks.findFirst({
      where: eq(agentTasks.id, taskId),
    });

    if (!task) {
      throw new Error(`Task ${taskId} not found`);
    }

    const executor = this.agentRegistryService.get(task.agentKey);

    await this.databaseService.db
      .update(agentTasks)
      .set({
        status: 'running',
        attempts: attemptNumber,
        startedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(agentTasks.id, task.id));

    const [run] = await this.databaseService.db
      .insert(agentRuns)
      .values({
        tenantId: task.tenantId,
        correlationId: task.correlationId,
        agentTaskId: task.id,
        status: 'running',
        inputJson: task.inputJson,
        promptKey: task.promptKey,
        promptVersion: task.promptVersion,
      })
      .returning();

    if (!run) {
      throw new Error(`Failed to create run for task ${task.id}`);
    }

    try {
      const executionInput = {
        taskId: task.id,
        tenantId: task.tenantId,
        correlationId: task.correlationId,
        leadId: task.leadId ?? undefined,
        payload: task.inputJson,
      };

      let execution;
      try {
        execution = await this.openClawService.executeWithFallback(
          executor,
          executionInput,
        );
      } catch (error) {
        if (task.leadId) {
          await this.auditService.logLeadEvent({
            tenantId: task.tenantId,
            correlationId: task.correlationId,
            leadId: task.leadId,
            eventType: 'agent.execution.openclaw_failed',
            payload: {
              taskId: task.id,
              agentKey: task.agentKey,
              error: serializeError(error),
            },
          });
        }
        throw error;
      }
      const result = execution.result;

      await this.databaseService.db
        .update(agentRuns)
        .set({
          status: 'completed',
          outputJson: result.output ?? null,
          provider: result.provider,
          model: result.model,
          latencyMs: result.latencyMs ?? null,
          completedAt: new Date(),
        })
        .where(eq(agentRuns.id, run.id));

      await this.databaseService.db
        .update(agentTasks)
        .set({
          status: 'completed',
          outputJson: result.output ?? null,
          provider: result.provider,
          model: result.model,
          completedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(agentTasks.id, task.id));

      if (task.leadId) {
        await this.auditService.logLeadEvent({
          tenantId: task.tenantId,
          correlationId: task.correlationId,
          leadId: task.leadId,
          eventType: 'agent.task.completed',
          payload: {
            taskId: task.id,
            agentKey: task.agentKey,
            engine: execution.engine,
            output: result.output ?? {},
          },
        });
      }

      if (task.leadId && execution.fallbackReason) {
        await this.auditService.logLeadEvent({
          tenantId: task.tenantId,
          correlationId: task.correlationId,
          leadId: task.leadId,
          eventType: 'agent.execution.inline_fallback',
          payload: {
            taskId: task.id,
            agentKey: task.agentKey,
            reason: execution.fallbackReason,
          },
        });
      }

      await this.handleTaskCompletion(task.id);
      return result;
    } catch (error) {
      const normalizedError = serializeError(error);
      await this.databaseService.db
        .update(agentRuns)
        .set({
          status: 'failed',
          errorJson: normalizedError,
          completedAt: new Date(),
        })
        .where(eq(agentRuns.id, run.id));
      throw error;
    }
  }

  async markTaskFailure(taskId: string, error: unknown, attemptNumber: number, maxAttempts: number) {
    const task = await this.databaseService.db.query.agentTasks.findFirst({
      where: eq(agentTasks.id, taskId),
    });

    if (!task) {
      return;
    }

    const status = attemptNumber >= maxAttempts ? 'failed' : 'retrying';
    await this.databaseService.db
      .update(agentTasks)
      .set({
        status,
        attempts: attemptNumber,
        errorJson: serializeError(error),
        updatedAt: new Date(),
      })
      .where(eq(agentTasks.id, task.id));

    if (task.leadId) {
      await this.auditService.logLeadEvent({
        tenantId: task.tenantId,
        correlationId: task.correlationId,
        leadId: task.leadId,
        eventType: 'agent.task.failed',
        payload: {
          taskId,
          status,
          attemptNumber,
          error: serializeError(error),
        },
      });
    }
  }

  private async handleTaskCompletion(taskId: string) {
    const task = await this.databaseService.db.query.agentTasks.findFirst({
      where: eq(agentTasks.id, taskId),
    });

    if (!task || !task.leadId) {
      return;
    }

    if (task.agentKey === LEAD_QUALIFIER_AGENT) {
      await this.databaseService.db
        .update(leads)
        .set({
          status: 'qualified',
          updatedAt: new Date(),
        })
        .where(eq(leads.id, task.leadId));

      const lead = await this.databaseService.db.query.leads.findFirst({
        where: and(eq(leads.id, task.leadId), eq(leads.tenantId, task.tenantId)),
      });

      if (!lead) {
        return;
      }

      await this.enqueueAgentTask({
        tenantId: task.tenantId,
        correlationId: task.correlationId,
        leadId: task.leadId,
        agentKey: FOLLOWUP_PLANNER_AGENT,
        payload: {
          qualification: task.outputJson ?? {},
          lead: {
            name: lead.name,
            company: lead.company,
            contactChannel: lead.contactChannel,
            source: lead.source,
          },
        },
      });
      return;
    }

    if (task.agentKey === FOLLOWUP_PLANNER_AGENT && task.outputJson) {
      const output = task.outputJson as Record<string, unknown>;
      await this.databaseService.db.insert(followupPlans).values({
        tenantId: task.tenantId,
        correlationId: task.correlationId,
        leadId: task.leadId,
        agentTaskId: task.id,
        status: 'draft',
        priority: String(output.priority ?? 'medium'),
        channelRecommendation: String(output.channel_recommendation ?? 'email'),
        suggestedNextMessage: String(output.suggested_next_message ?? ''),
        internalNotes: String(output.internal_notes ?? ''),
        followUpDueAt: new Date(String(output.follow_up_due_date ?? new Date().toISOString())),
        rawJson: output,
      });

      await this.databaseService.db
        .update(leads)
        .set({
          status: 'followup_ready',
          updatedAt: new Date(),
        })
        .where(eq(leads.id, task.leadId));
    }
  }
}

function serializeError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
    };
  }

  return {
    message: 'Unknown error',
  };
}
