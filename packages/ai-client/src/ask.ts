import { z } from "zod";

export const QUESTION_KINDS = ["one", "many", "date", "color", "text"] as const;
export const Question = z.object({
  q: z.string().max(140),
  kind: z.enum(QUESTION_KINDS).optional(),
  options: z.array(z.string().max(50)).max(6).optional(),
  recommended: z.number().int().min(0).max(5).optional(),
});
export const AskUser = z.object({
  questions: z.array(Question).refine((q) => q.length > 0 && q.length < 4, "ask 1 to 3 questions"),
});
export const Answers = z.object({
  answers: z.array(z.object({ q: z.string(), a: z.union([z.string(), z.array(z.string())]) })),
});
