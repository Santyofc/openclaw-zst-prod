import { z } from 'zod';

export const followupPlanSchema = z.object({
  suggested_next_message: z.string().min(10),
  channel_recommendation: z.enum(['email', 'phone', 'whatsapp', 'linkedin']),
  priority: z.enum(['low', 'medium', 'high']),
  follow_up_due_date: z.string().datetime(),
  internal_notes: z.string().min(5),
});

export type GeneratedFollowupPlan = z.infer<typeof followupPlanSchema>;

