import { z } from "zod";

// what can be done to words that are there
export const REWRITES = ["improve", "shorter", "longer", "fix", "tone", "translate"] as const;
// what can be written where the caret stands
export const NEW = ["summarise", "write", "continue", "draft", "outline"] as const;
export const TONES = ["friendly", "confident", "formal", "plain"] as const;
// a page can be summarised whole; anything that is given back changed has to fit an answer
export const MOST = { change: 20_000, read: 60_000 };

export const WriteRequest = z
  .object({
    // change: words are there and the person says in their own what to do with them
    task: z.enum([...REWRITES, "change", ...NEW]),
    tone: z.enum(TONES).optional(),
    language: z.string().min(1).max(40).optional(),
    instruction: z.string().max(2000).default(""),
    // markdown. what is to be changed, or read for a summary
    text: z.string().max(MOST.read).default(""),
    title: z.string().max(300).default(""),
    headings: z.array(z.string().max(300)).max(60).default([]),
    before: z.string().max(4000).default(""),
    after: z.string().max(2000).default(""),
    // the last answer, when they want it again or otherwise
    earlier: z.string().max(MOST.read).optional(),
    // new words that stand in the middle of a line
    inline: z.boolean().default(false),
  })
  .refine((r) => r.task === "summarise" || r.text.length <= MOST.change, "too long to change")
  .refine((r) => r.task !== "tone" || r.tone, "which tone")
  .refine((r) => r.task !== "translate" || r.language, "which language");
export type WriteRequest = z.infer<typeof WriteRequest>;
export type WriteAsk = z.input<typeof WriteRequest>;
export type WriteTask = WriteRequest["task"];

// the last thing sent. an answer without it was cut off on the way
export const END = "\u0004";
// sent in its place when the model's own rules stopped it
export const BARRED = "\u0018";
// an answer that is for the person and not for the page
export const NOTE = "NOTE:";

// a picture or a design in the text: it is not sent, only its place
export const ref = (n: number, name: string) =>
  `[[keep ${n}: ${
    name
      .replace(/[[\]\n]/g, " ")
      .trim()
      .slice(0, 80) || "picture"
  }]]`;
export const REF = /\[\[keep (\d+)(?::[^\]\n]*)?\]\]/g;
