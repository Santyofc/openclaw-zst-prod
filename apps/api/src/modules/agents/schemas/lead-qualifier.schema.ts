import { z } from 'zod';

export const leadQualificationSchema = z.object({
  intent: z.enum(['discovery', 'proposal', 'support', 'partnership', 'unknown']),
  urgency: z.enum(['low', 'medium', 'high']),
  budget_fit: z.enum(['unknown', 'low', 'medium', 'high']),
  service_fit: z.enum(['low', 'medium', 'high']),
  score: z.number().int().min(0).max(100),
  next_best_action: z.string().min(5),
  short_summary: z.string().min(5),
});

export type LeadQualification = z.infer<typeof leadQualificationSchema>;

