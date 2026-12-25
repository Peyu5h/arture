import { TimelineOp } from "@arture/video/ops";
import { z } from "zod";

// files come from the person, never from the agent. captions are made from the sound, by the
// panel that can hear it, and it breaks their lines as well
const NOT_ITS = new Set([
  "add_asset",
  "delete_asset",
  "add_captions",
  "split_caption",
  "join_caption",
  "remake_captions",
]);
// every op of the document the agent may use, by name
export const OPS: ReadonlyMap<string, z.ZodObject> = new Map(
  TimelineOp.options.flatMap((o) => {
    const name = o.shape.op.value;
    return NOT_ITS.has(name) ? [] : [[name as string, o as unknown as z.ZodObject]];
  }),
);

// changes to the whole edit that people ask for in one breath, written out as ordinary ops
export const CutOp = z.object({
  op: z.literal("cut"),
  ranges: z
    .array(z.tuple([z.number().min(0), z.number()]))
    .min(1)
    .describe("[from, to] each, all in times as they are now"),
  sound: z.array(z.string()).optional().describe("audio tracks to cut as well, such as a voice"),
});
export const PaceOp = z.object({
  op: z.literal("pace"),
  by: z.number().min(0.25).max(4).describe("1.5 is half as fast again"),
});
export const ResizeOp = z.object({
  op: z.literal("resize"),
  w: z.number().int().min(16).max(7680),
  h: z.number().int().min(16).max(7680),
});
export const WholeOp = z.discriminatedUnion("op", [CutOp, PaceOp, ResizeOp]);
export type WholeOp = z.infer<typeof WholeOp>;
export const WHOLE: ReadonlySet<string> = new Set(WholeOp.options.map((o) => o.shape.op.value));

export const EditTimeline = z.object({
  label: z.string().min(1).max(80).describe("what it does, 2 to 5 words, shown to the user"),
  ops: z
    .array(z.looseObject({ op: z.string() }))
    .refine((o) => o.length > 0 && o.length <= 200, "a batch takes 1 to 200 ops"),
});
export const ReadTimeline = z.object({
  from: z.number().optional(),
  to: z.number().optional(),
});
export const FindSilences = z.object({
  id: z.string().optional().describe("a clip, else all with sound"),
  shortest: z.number().min(0.1).max(10).optional().describe("seconds, else 0.5"),
  level: z.number().min(-60).max(-3).optional().describe("dB, else judged against the voice"),
});
export const SHEET = 12;
export const LookAt = z.object({
  at: z.array(z.number().min(0)).max(SHEET).optional().describe("seconds, 6 to 12 of them"),
});
