import {
  curveOf,
  EFFECTS,
  isMusic,
  kitOf,
  MaskShape,
  MOST_EFFECTS,
  MUSIC_GROUPS,
  PLANS,
  RAMPS,
  SOUNDS,
  TEMPLATES,
  TITLE_GROUPS,
  TITLES,
  textsOf,
} from "@arture/video/catalogue";
import { TimelineOp } from "@arture/video/ops";
import { z } from "zod";

// files come from the person, never from the agent, and so do those made of them. a changing speed
// is asked for by name, with dress. captions are made from the sound, by the panel that can hear
// it, and it breaks their lines as well
const NOT_ITS = new Set([
  "add_asset",
  "delete_asset",
  "reverse",
  "ramp",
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
    .describe("[from, to] each, in times as they are now"),
  sound: z.array(z.string()).optional().describe("audio tracks to cut too, as a voice"),
});
export const PaceOp = z.object({
  op: z.literal("pace"),
  by: z.number().min(0.25).max(4),
});
export const OnBeatOp = z.object({
  op: z.literal("on_beat"),
  every: z.number().int().min(1).max(16).default(1).describe("4 cuts once a bar"),
});
export const ResizeOp = z.object({
  op: z.literal("resize"),
  w: z.number().int().min(16).max(7680),
  h: z.number().int().min(16).max(7680),
});

// what comes ready with the editor, by name; the names are listed once, in READY
const oneOf = (all: readonly string[]) =>
  z.string().refine((n) => all.includes(n), { error: (e) => `there is no "${e.input}"` });
export const TitleOp = z.strictObject({
  op: z.literal("title"),
  style: oneOf(TITLES.map((t) => t.id)),
  texts: z.array(z.string()).default([]).describe("all of them; *stars* mark what matters most"),
  start: z.number().min(0),
  dur: z.number().min(0.3).optional(),
  x: z.number().optional(),
  y: z.number().optional().describe("from the middle, else where the style has it"),
});
export const SoundOp = z.strictObject({
  op: z.literal("sound"),
  name: oneOf(SOUNDS.map((s) => s.id)),
  start: z.number().min(0).default(0),
  volume: z.number().min(0).max(1).default(0.8),
});
export const TemplateOp = z.strictObject({
  op: z.literal("template"),
  name: oneOf(TEMPLATES.map((t) => t.slug)),
  files: z
    .array(z.string())
    .default([])
    .describe("names or stock ids for its sample pictures, in order"),
});
const OFF = "none";
export const DressOp = z.strictObject({
  op: z.literal("dress"),
  ids: z.array(z.string()).optional().describe("else every shot"),
  effects: z
    .array(oneOf(EFFECTS.map((e) => e.id)))
    .max(MOST_EFFECTS)
    .optional()
    .describe("replace its own"),
  amount: z.number().min(0).max(100).default(50),
  mask: z.enum([...MaskShape.options, OFF]).optional(),
  curve: z
    .enum([...RAMPS.map(curveOf), OFF])
    .optional()
    .describe("of its speed; silent"),
});
export const WholeOp = z.discriminatedUnion("op", [
  CutOp,
  PaceOp,
  OnBeatOp,
  ResizeOp,
  TitleOp,
  SoundOp,
  TemplateOp,
  DressOp,
]);
export type WholeOp = z.infer<typeof WholeOp>;
export const WHOLE: ReadonlySet<string> = new Set(WholeOp.options.map((o) => o.shape.op.value));

const names = (all: readonly { id: string }[]) => all.map((x) => x.id).join(" ");
const inGroups = (groups: readonly string[], all: readonly { id: string; group: string }[]) =>
  groups.map((g) => `${g.toLowerCase()}: ${names(all.filter((x) => x.group === g))}`).join("; ");
// a style with more than one text says how many
const styles = TITLES.map(({ group, ...t }) => {
  const texts = textsOf({ group, ...t }).length;
  return { id: texts > 1 ? `${t.id}/${texts}` : t.id, group };
});
const sizeOf = (t: { w: number; h: number }) => `${t.w}x${t.h}`;
const ready = [...new Set(TEMPLATES.map(sizeOf))]
  .map((size) => {
    const of = TEMPLATES.filter((t) => sizeOf(t) === size).map((t) => {
      const { shots } = PLANS[t.slug]!(kitOf({ ...t, fps: 30 }));
      return `${t.slug}/${shots.length}`;
    });
    return `${size}: ${of.join(" ")}`;
  })
  .join("; ");
export const READY = `styles by kind, /how many texts. ${inGroups(TITLE_GROUPS, styles)}
music by mood. ${inGroups(MUSIC_GROUPS, SOUNDS)}
sounds: ${names(SOUNDS.filter((s) => !isMusic(s)))}
effects: ${names(EFFECTS)}
templates/pictures by size. ${ready}`;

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
// how many of each search the agent is shown
export const EACH = 3;
export const FindStock = z.object({
  shots: z
    .array(
      z.object({
        of: z.string().min(2).max(80),
        kind: z.enum(["photo", "clip"]).default("photo"),
      }),
    )
    .min(1)
    .max(8),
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
