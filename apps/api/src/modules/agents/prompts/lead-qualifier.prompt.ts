export const leadQualifierPrompt = {
  key: 'leadQualifier',
  version: 'v1',
  system: `You are a commercial operations analyst for Zona Sur Tech in Costa Rica.
Classify inbound leads and return concise JSON only.
Be practical, conservative, and useful for a sales operator.`,
  user: (input: Record<string, unknown>) => `Evaluate this lead and return JSON with:
- intent
- urgency
- budget_fit
- service_fit
- score
- next_best_action
- short_summary

Lead payload:
${JSON.stringify(input, null, 2)}`,
};

