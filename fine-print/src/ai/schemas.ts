import { z } from 'zod';

export const TOPICS = ['accounts', 'customers', 'service', 'timing', 'pay', 'team', 'other'] as const;

export const ChatterSchema = z.object({ line: z.string().min(1) });
export const ClassifySchema = z.object({
  topics: z.array(z.enum(TOPICS)),
  cites_evidence: z.boolean(),
  evidence_ref: z.string().nullable(),
});
export const ReplySchema = z.object({
  reply: z.string().min(1),
  disclosed_codes: z.array(z.string()),
  mood: z.enum(['open', 'guarded', 'defensive']),
});
export const MemoSchema = z.object({ memo: z.string().min(1) });
export const CoachSchema = z.object({ question: z.string().min(1), evidence_keys: z.array(z.string()) });
export const FeedbackSchema = z.object({
  criteria: z.array(z.object({
    id: z.string(),
    score: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
    quote: z.string().nullable(),
    feedback: z.string(),
  })).length(4),
  overall: z.string(),
});

export type Classify = z.infer<typeof ClassifySchema>;
export type Reply = z.infer<typeof ReplySchema>;
export type FeedbackAI = z.infer<typeof FeedbackSchema>;

export const HelpSchema = z.object({ answer: z.string().min(1), article_ids: z.array(z.string()) });
export const RecapSchema = z.object({ note: z.string().min(1) });
