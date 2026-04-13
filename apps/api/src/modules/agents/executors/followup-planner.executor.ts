import { Injectable } from '@nestjs/common';

import { LiteLlmService } from '../../llm/litellm.service';
import { AgentExecutor, AgentTaskInput, AgentTaskResult } from '../agent-contracts';
import { FOLLOWUP_PLANNER_AGENT } from '../agents.constants';
import { followupPlannerPrompt } from '../prompts/followup-planner.prompt';
import {
  GeneratedFollowupPlan,
  followupPlanSchema,
} from '../schemas/followup-planner.schema';

export interface FollowupPlannerPayload extends Record<string, unknown> {
  qualification: Record<string, unknown>;
  lead: {
    name: string;
    company?: string | null;
    contactChannel: string;
    source: string;
  };
}

@Injectable()
export class FollowupPlannerExecutor
  implements AgentExecutor<FollowupPlannerPayload, GeneratedFollowupPlan>
{
  readonly agentKey = FOLLOWUP_PLANNER_AGENT;
  readonly promptKey = followupPlannerPrompt.key;
  readonly promptVersion = followupPlannerPrompt.version;

  constructor(private readonly liteLlmService: LiteLlmService) {}

  buildExecutionDefinition(input: AgentTaskInput<FollowupPlannerPayload>) {
    return {
      agentKey: this.agentKey,
      promptKey: this.promptKey,
      promptVersion: this.promptVersion,
      systemPrompt: followupPlannerPrompt.system,
      userPrompt: followupPlannerPrompt.user(input.payload),
      schema: followupPlanSchema,
      mockFactory: buildFollowupPlan,
    };
  }

  async execute(input: AgentTaskInput<FollowupPlannerPayload>): Promise<AgentTaskResult<GeneratedFollowupPlan>> {
    const definition = this.buildExecutionDefinition(input);
    const response = await this.liteLlmService.completeJson({
      taskId: input.taskId,
      promptKey: definition.promptKey,
      promptVersion: definition.promptVersion,
      systemPrompt: definition.systemPrompt,
      userPrompt: definition.userPrompt,
      schema: definition.schema,
      mockFactory: definition.mockFactory ? () => definition.mockFactory(input.payload) : undefined,
    });

    return {
      status: 'completed',
      output: response.data,
      provider: response.provider,
      model: response.model,
      promptKey: this.promptKey,
      promptVersion: this.promptVersion,
      latencyMs: response.latencyMs,
    };
  }
}

function buildFollowupPlan(payload: FollowupPlannerPayload): GeneratedFollowupPlan {
  const qualification = payload.qualification;
  const urgency = qualification.urgency === 'high' ? 'high' : 'medium';
  const channel =
    payload.lead.contactChannel === 'whatsapp' ? 'whatsapp' : 'email';
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + (urgency === 'high' ? 1 : 2));

  return {
    suggested_next_message: `Hi ${payload.lead.name}, thanks for reaching out to Zona Sur Tech. I reviewed your request and I'd like to confirm scope, timeline, and current workflow so we can recommend the best next step.`,
    channel_recommendation: channel,
    priority: urgency,
    follow_up_due_date: dueDate.toISOString(),
    internal_notes: `Treat as ${urgency} priority. Validate scope and budget before proposing solution options.`,
  };
}
