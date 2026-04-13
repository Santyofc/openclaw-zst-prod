import { Injectable } from '@nestjs/common';

import { AgentExecutor } from './agent-contracts';
import { FollowupPlannerExecutor } from './executors/followup-planner.executor';
import { LeadQualifierExecutor } from './executors/lead-qualifier.executor';

@Injectable()
export class AgentRegistryService {
  private readonly executors: Map<string, AgentExecutor<any, any>>;

  constructor(
    leadQualifierExecutor: LeadQualifierExecutor,
    followupPlannerExecutor: FollowupPlannerExecutor,
  ) {
    this.executors = new Map<string, AgentExecutor<any, any>>([
      [leadQualifierExecutor.agentKey, leadQualifierExecutor],
      [followupPlannerExecutor.agentKey, followupPlannerExecutor],
    ]);
  }

  get(agentKey: string): AgentExecutor<any, any> {
    const executor = this.executors.get(agentKey);
    if (!executor) {
      throw new Error(`Unknown agent ${agentKey}`);
    }
    return executor;
  }
}
