import { Color } from "@arture/schema";
import { z } from "zod";

const signed = z.number().min(-100).max(100).optional();
const part = z.number().min(0).max(100).optional();

export const BANDS = [
  "red",
  "orange",
  "yellow",
  "green",
  "aqua",
  "blue",
  "purple",
  "magenta",
] as const;
export type Band = (typeof BANDS)[number];

const Point = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]);
export type Point = z.infer<typeof Point>;
const Line = z.array(Point).min(2).max(16).optional();
export const CHANNELS = ["rgb", "r", "g", "b"] as const;
export type Channel = (typeof CHANNELS)[number];

const Mix = z.object({ h: signed, s: signed, l: signed });
// black, middle and white of what goes in, black and white of what comes out; 0 to 1
const Levels = z.object({
  black: z.number().min(0).max(1).default(0),
  mid: z.number().min(0.1).max(9.99).default(1),
  white: z.number().min(0).max(1).default(1),
  from: z.number().min(0).max(1).default(0),
  to: z.number().min(0).max(1).default(1),
});
export type Levels = z.infer<typeof Levels>;

// what can be done to the light and colour of a layer. absent means untouched
export const Develop = z.object({
  exposure: signed,
  contrast: signed,
  highlights: signed,
  shadows: signed,
  whites: signed,
  blacks: signed,
  temperature: signed,
  tint: signed,
  vibrance: signed,
  saturation: signed,
  hue: z.number().min(-180).max(180).optional(),
  mix: z.partialRecord(z.enum(BANDS), Mix).optional(),
  curves: z.object({ rgb: Line, r: Line, g: Line, b: Line }).optional(),
  levels: Levels.optional(),
  // a colour laid into the dark and the light parts
  split: z.object({ shadows: Color, lights: Color, amount: part }).optional(),
  clarity: signed,
  sharpen: part,
  smooth: part,
  // in px of the picture
  blur: z.number().min(0).max(250).optional(),
  vignette: signed,
  grain: part,
  fade: part,
  invert: z.boolean().optional(),
  mono: z.boolean().optional(),
  // dark parts take the first colour and light parts the second
  duotone: z.tuple([Color, Color]).optional(),
  posterize: z.number().int().min(2).max(32).optional(),
  threshold: z.number().min(0).max(1).optional(),
  pixelate: z.number().min(0).max(200).optional(),
  // a ready look laid under the settings above, and how strongly
  look: z.object({ id: z.string(), amount: z.number().min(0).max(100) }).optional(),
});
export type Develop = z.infer<typeof Develop>;

// settings with one number each, in the order they are worked through
export const SLIDERS = [
  "exposure",
  "contrast",
  "highlights",
  "shadows",
  "whites",
  "blacks",
  "temperature",
  "tint",
  "vibrance",
  "saturation",
  "hue",
  "clarity",
  "sharpen",
  "smooth",
  "blur",
  "vignette",
  "grain",
  "fade",
] as const satisfies readonly (keyof Develop)[];
export type Slider = (typeof SLIDERS)[number];

const plainLine = (l: Point[] | undefined) =>
  !l || (l.length === 2 && l[0]![0] === l[0]![1] && l[1]![0] === l[1]![1] && l[1]![0] === 1);
const plainLevels = (l: Levels) =>
  !l.black && l.mid === 1 && l.white === 1 && !l.from && l.to === 1;

// without settings that change nothing, so that none is left when all are back at zero
export function tidy(d: Develop): Develop | undefined {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(d)) {
    if (v === undefined || v === 0 || v === false) continue;
    if (k === "curves") {
      const some = Object.entries(d.curves!).filter(([, l]) => l && !plainLine(l));
      if (some.length) out.curves = Object.fromEntries(some);
    } else if (k === "levels") {
      if (!plainLevels(d.levels!)) out.levels = v;
    } else if (k === "mix") {
      const some = Object.entries(d.mix!).filter(([, m]) => m && (m.h || m.s || m.l));
      if (some.length) out.mix = Object.fromEntries(some);
    } else if (k === "look" ? d.look!.amount > 0 : k !== "split" || d.split!.amount) out[k] = v;
  }
  return Object.keys(out).length ? (out as Develop) : undefined;
}
