import { BANDS, BLENDS, LOOKS, SLIDERS, type Slider } from "@arture/photo";
import { Color, PhotoEdit } from "@arture/schema";
import { z } from "zod";

// places and sizes are parts of the picture, which a model reads off a small view of it
const part = z.number().min(-200).max(300);
const id = z.string();
const at = { x: part, y: part, w: part, h: part };
const box = z.object({ x: part.optional(), y: part.optional(), w: part.optional() });

export const Area = z.object({
  shape: z
    .enum(["box", "round", "top", "bottom", "left", "right", "subject", "chosen"])
    .describe(
      "top: from the top edge down to h, fading out; subject: what the photo is of; chosen: what the person selected",
    ),
  ...z.object(at).partial().shape,
  soft: z.number().min(0).max(100).optional().describe("how gently it ends, 30 when left out"),
  around: z.boolean().optional().describe("everything but this"),
});
export type Area = z.infer<typeof Area>;

const Look = z.object({
  id: z.enum(LOOKS.map((l) => l.id)),
  amount: z.number().min(0).max(100).default(100),
});
const n = z.number().optional();
const amounts = Object.fromEntries(SLIDERS.map((k) => [k, n])) as Record<Slider, typeof n>;
const Light = z.object({
  ...amounts,
  look: Look.optional(),
  mono: z.boolean().optional(),
  invert: z.boolean().optional(),
  bands: z.array(z.object({ band: z.enum(BANDS), h: n, s: n, l: n })).optional(),
  curve: z.array(z.tuple([z.number(), z.number()])).optional(),
  split: z.object({ shadows: Color, lights: Color, amount: z.number() }).optional(),
  duotone: z.tuple([Color, Color]).optional().describe("for the dark and the light parts"),
});
export type Light = z.infer<typeof Light>;

const Fill = z.union([
  Color,
  z.object({ colors: z.array(Color).min(2).max(4), angle: z.number().optional() }),
]);
// a layer that is made can be named here and used in the rest of the batch
const as = z.string().optional();

export const PhotoStep = z.discriminatedUnion("do", [
  z.object({
    do: z.literal("light"),
    id: id.optional(),
    set: Light.describe("what is named changes, 0 takes it back"),
    only: Area.optional(),
    reset: z.boolean().optional().describe("forget what was set before"),
  }),
  z.object({
    do: z.literal("words"),
    id: id.optional(),
    as,
    text: z.string().optional(),
    font: z.string().optional().describe("a Google font"),
    size: z.number().positive().optional().describe("% of the picture's height"),
    weight: z.number().optional(),
    italic: z.boolean().optional(),
    color: Color.optional(),
    align: z.enum(["left", "center", "right"]).optional(),
    ...box.shape,
  }),
  z.object({ do: z.literal("shape"), as, name: z.string(), color: Color, ...at }),
  z.object({ do: z.literal("fill"), id: id.optional(), as, fill: Fill, only: Area.optional() }),
  z.object({
    do: z.literal("photo"),
    as,
    search: z.string().min(2).describe("scene and mood, two to five words"),
    ...box.shape,
  }),
  z.object({
    do: z.literal("layer"),
    id,
    name: z.string().optional(),
    visible: z.boolean().optional(),
    locked: z.boolean().optional(),
    opacity: z.number().min(0).max(100).optional(),
    blend: z.enum(BLENDS).optional(),
    clip: z.boolean().optional().describe("shows only where the layer below does"),
    ...z.object(at).partial().shape,
    rotation: z.number().optional(),
    flip: z.enum(["x", "y", "none"]).optional(),
  }),
  z.object({
    do: z.literal("order"),
    id,
    over: z.string().nullable().describe("the layer it goes on, null for the bottom"),
  }),
  z.object({ do: z.literal("mask"), id, only: Area.nullable().describe("null shows all of it") }),
  z.object({ do: z.literal("copy"), id, as }),
  z.object({ do: z.literal("remove"), id }),
  z.object({
    do: z.literal("crop"),
    ratio: z.string().optional().describe("such as 4:5, as large as fits round x, y"),
    ...z.object(at).partial().shape,
    turn: z.number().min(-45).max(45).optional().describe("degrees, to level a horizon"),
  }),
  z.object({ do: z.literal("turn"), by: z.literal([90, -90, 180]) }),
  z.object({ do: z.literal("mirror"), axis: z.enum(["x", "y"]) }),
  z.object({
    do: z.literal("size"),
    w: z.number().int().min(1).max(8192),
    h: z.number().int().min(1).max(8192),
    room: z.boolean().optional().describe("room round the picture changes, not its scale"),
  }),
]);
export type PhotoStep = z.infer<typeof PhotoStep>;

export const EditLayers = z.object({
  label: z.string().min(3).max(60).describe("what this does, for the person: Warm evening light"),
  edits: z.array(PhotoStep).min(1).max(40),
});
export type EditLayers = z.infer<typeof EditLayers>;

export const Retouch = z.object({
  id: id.optional().describe("a picture layer; the active one when left out"),
  ...PhotoEdit.shape,
});
export const LookPhoto = z.object({
  id: id.optional().describe("one layer alone; the whole picture when left out"),
  before: z.boolean().optional().describe("without light and looks"),
});
