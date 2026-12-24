import { z } from "zod";

// one request with its finished work: the calls the agent's own tools take, saved as data.
// "page" stands for the open page, tmp_ names hold from one turn to the next
export const Turn = z.object({
  // the words on the chip, 1 to 3 of them
  label: z.string().max(28),
  prompt: z.string().max(160),
  steps: z
    .array(
      z.object({
        tool: z.enum(["show_plan", "apply_ops", "add_element", "apply_palette", "apply_fonts"]),
        input: z.record(z.string(), z.unknown()),
      }),
    )
    .min(1),
  reply: z.string().max(240),
});
export type Turn = z.infer<typeof Turn>;

// next are changes to the finished design; each one works after any of the others, or alone
export const Showcase = z.object({
  id: z.string(),
  title: z.string().max(28),
  note: z.string().max(28),
  start: Turn,
  next: z.array(Turn).min(3).max(4),
});
export type Showcase = z.infer<typeof Showcase>;
