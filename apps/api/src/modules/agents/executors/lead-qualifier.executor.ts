import { Injectable } from '@nestjs/common';

import { LiteLlmService } from '../../llm/litellm.service';
import { AgentExecutor, AgentTaskInput, AgentTaskResult } from '../agent-contracts';
import { LEAD_QUALIFIER_AGENT } from '../agents.constants';
import { leadQualifierPrompt } from '../prompts/lead-qualifier.prompt';
import { LeadQualification, leadQualificationSchema } from '../schemas/lead-qualifier.schema';

export interface LeadQualifierPayload extends Record<string, unknown> {
  name: string;
  company?: string;
  contactChannel: string;
  message: string;
  budgetHint?: string;
  source: string;
}

@Injectable()
export class LeadQualifierExecutor
  implements AgentExecutor<LeadQualifierPayload, LeadQualification>
{
  readonly agentKey = LEAD_QUALIFIER_AGENT;
  readonly promptKey = leadQualifierPrompt.key;
  readonly promptVersion = leadQualifierPrompt.version;

  constructor(private readonly liteLlmService: LiteLlmService) {}

  buildExecutionDefinition(input: AgentTaskInput<LeadQualifierPayload>) {
    return {
      agentKey: this.agentKey,
      promptKey: this.promptKey,
      promptVersion: this.promptVersion,
      systemPrompt: leadQualifierPrompt.system,
      userPrompt: leadQualifierPrompt.user(input.payload),
      schema: leadQualificationSchema,
      mockFactory: buildLeadQualification,
    };
  }

  async execute(input: AgentTaskInput<LeadQualifierPayload>): Promise<AgentTaskResult<LeadQualification>> {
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

function buildLeadQualification(payload: LeadQualifierPayload): LeadQualification {
  const message = payload.message.toLowerCase();
  const source = payload.source.toLowerCase();
  const company = payload.company?.toLowerCase() ?? '';
  const budget = payload.budgetHint?.toLowerCase() ?? '';

  const intent = message.includes('proposal') || message.includes('cotiza')
    ? 'proposal'
    : message.includes('support')
      ? 'support'
      : 'discovery';
  const urgency = message.includes('urgent') || message.includes('today') ? 'high' : 'medium';
  const budget_fit =
    budget.includes('$') || budget.includes('usd') || budget.includes('₡')
      ? 'medium'
      : 'unknown';
  const service_fit =
    message.includes('automation') ||
    message.includes('crm') ||
    message.includes('bot') ||
    company.includes('tech') ||
    source.includes('website')
      ? 'high'
      : 'medium';

  const score =
    (urgency === 'high' ? 35 : 20) +
    (service_fit === 'high' ? 35 : 20) +
    (budget_fit === 'medium' ? 15 : 5) +
    (intent === 'proposal' ? 15 : 10);

  return {
    intent,
    urgency,
    budget_fit,
    service_fit,
    score: Math.min(score, 100),
    next_best_action:
      urgency === 'high'
        ? 'Call the lead and confirm discovery scope today.'
        : 'Send a discovery reply with a short qualification checklist.',
    short_summary: `Lead from ${payload.source} requesting ${intent} support via ${payload.contactChannel}.`,
  };
}
