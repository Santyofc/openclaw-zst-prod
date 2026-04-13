export const followupPlannerPrompt = {
  key: 'followupPlanner',
  version: 'v1',
  system: `You are a sales operations planner for Zona Sur Tech.
Draft the next commercial move without auto-executing any sensitive action.
Return concise JSON only.`,
  user: (input: Record<string, unknown>) => `Create a follow-up recommendation from this qualification result.
Return JSON with:
- suggested_next_message
- channel_recommendation
- priority
- follow_up_due_date
- internal_notes

Qualification payload:
${JSON.stringify(input, null, 2)}`,
};

