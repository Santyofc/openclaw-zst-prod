import {
  FOLLOWUP_PLANNER_AGENT,
  LEAD_QUALIFIER_AGENT,
} from '../agents/agents.constants';

export interface OpenClawExecutionTarget {
  businessAgentKey: string;
  openClawAgentId: string;
  openClawSubagentId: string;
  openClawFlowId: string;
  description: string;
}

export const OPENCLAW_EXECUTION_TARGETS: Record<string, OpenClawExecutionTarget> = {
  [LEAD_QUALIFIER_AGENT]: {
    businessAgentKey: LEAD_QUALIFIER_AGENT,
    openClawAgentId: LEAD_QUALIFIER_AGENT,
    openClawSubagentId: 'lead_qualifier',
    openClawFlowId: 'lead_pipeline',
    description: 'Qualifies inbound leads and returns structured JSON.',
  },
  [FOLLOWUP_PLANNER_AGENT]: {
    businessAgentKey: FOLLOWUP_PLANNER_AGENT,
    openClawAgentId: FOLLOWUP_PLANNER_AGENT,
    openClawSubagentId: 'followup_planner',
    openClawFlowId: 'lead_pipeline',
    description: 'Builds a follow-up recommendation from a qualified lead.',
  },
};

