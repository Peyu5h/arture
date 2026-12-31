import { Color } from "@arture/schema";
import { z } from "zod";

// photo tones, each -100 to 100 or 0 to 100, as sliders have them
const both = z.number().min(-100).max(100).optional();
const up = z.number().min(0).max(100).optional();

export const FilterName = z.enum([
  "vivid",
  "film",
  "golden",
  "teal",
  "cool",
  "dusk",
  "rose",
  "mint",
  "faded",
  "matte",
  "sepia",
  "mono",
  "noir",
  "silver",
]);
export type FilterName = z.infer<typeof FilterName>;

export const Look = z.object({
  filter: FilterName.optional(),
  amount: up.describe("0 to 100"),
  brightness: both.describe("-100 to 100, as the next"),
  contrast: both,
  highlights: both,
  shadows: both,
  saturation: both,
  warmth: both,
  tint: both.describe("below 0 is green"),
  sharpness: up,
  vignette: up,
  blur: up,
});
export type Look = z.infer<typeof Look>;

export const Chroma = z.object({
  color: Color.describe("of the screen"),
  reach: z.number().min(0).max(100).default(35),
  soft: z.number().min(0).max(100).default(15),
});
export type Chroma = z.infer<typeof Chroma>;

type Rgb = readonly [number, number, number];
interface Tones {
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  tint: number;
  vignette: number;
  // blacks lifted to grey
  fade: number;
  // colour laid into the dark and the light parts
  shadows: Rgb;
  lights: Rgb;
}
const FLAT: Tones = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  tint: 0,
  vignette: 0,
  fade: 0,
  shadows: [0, 0, 0],
  lights: [0, 0, 0],
};
export const FILTERS: Record<FilterName, { label: string } & Partial<Tones>> = {
  vivid: { label: "Vivid", contrast: 22, saturation: 34, brightness: 3 },
  film: {
    label: "Film",
    contrast: 16,
    saturation: -12,
    warmth: 8,
    fade: 14,
    shadows: [-3, 2, 6],
    lights: [6, 3, -4],
  },
  golden: {
    label: "Golden hour",
    brightness: 4,
    contrast: 8,
    saturation: 12,
    warmth: 34,
    lights: [8, 3, -8],
  },
  teal: {
    label: "Teal",
    contrast: 18,
    saturation: 8,
    shadows: [-14, 4, 14],
    lights: [14, 4, -14],
  },
  cool: { label: "Cool", contrast: 8, saturation: -8, warmth: -30, shadows: [-2, 0, 8] },
  dusk: {
    label: "Dusk",
    brightness: -8,
    contrast: 14,
    saturation: -6,
    shadows: [4, -4, 16],
    lights: [12, 0, -2],
    vignette: 24,
  },
  rose: {
    label: "Rose",
    brightness: 5,
    contrast: -4,
    saturation: -6,
    tint: 14,
    fade: 8,
    lights: [8, 0, 3],
  },
  mint: {
    label: "Mint",
    brightness: 4,
    saturation: -14,
    tint: -12,
    fade: 10,
    shadows: [-4, 6, 4],
  },
  faded: { label: "Faded", brightness: 5, contrast: -18, saturation: -28, fade: 26, warmth: 6 },
  matte: { label: "Matte", contrast: 6, saturation: -18, fade: 22, shadows: [0, 0, 5] },
  sepia: {
    label: "Sepia",
    contrast: 6,
    saturation: -100,
    shadows: [8, 1, -8],
    lights: [10, 3, -14],
  },
  mono: { label: "Mono", contrast: 8, saturation: -100 },
  noir: { label: "Noir", brightness: -6, contrast: 46, saturation: -100, vignette: 34 },
  silver: {
    label: "Silver",
    brightness: 4,
    contrast: 26,
    saturation: -72,
    warmth: -8,
    fade: 6,
  },
};

// what the picture is worked out from, as the shader takes it
export interface Grade {
  // three rows of red, green, blue and a constant
  matrix: number[];
  contrast: number;
  // the light and the dark parts on their own, darker or lighter
  high: number;
  low: number;
  shadows: Rgb;
  lights: Rgb;
  fade: number;
  sharpness: number;
  vignette: number;
  blur: number;
}

const LUMA = [0.2126, 0.7152, 0.0722] as const;
export function gradeOf(look: Look): Grade {
  const part = (look.amount ?? 100) / 100;
  const own = { ...FLAT, ...(look.filter && FILTERS[look.filter]) };
  const all = (k: "brightness" | "contrast" | "saturation" | "warmth" | "tint" | "vignette") =>
    (own[k] * part + (look[k] ?? 0)) / 100;
  const s = Math.max(0, 1 + all("saturation") * (all("saturation") > 0 ? 1.4 : 1));
  // stops of light, so it brightens as a camera does
  const light = 2 ** (all("brightness") * 1.2);
  const [warm, tint] = [all("warmth") * 0.22, all("tint") * 0.16];
  const gain = [1 + warm + tint * 0.5, 1 - tint, 1 - warm + tint * 0.5];
  const matrix = [0, 1, 2].flatMap((row) => [
    ...LUMA.map((l, col) => (l * (1 - s) + (row === col ? s : 0)) * gain[row]! * light),
    0,
  ]);
  const tone = (c: Rgb): Rgb => [(c[0] * part) / 100, (c[1] * part) / 100, (c[2] * part) / 100];
  return {
    matrix,
    contrast: all("contrast"),
    high: (look.highlights ?? 0) / 100,
    low: (look.shadows ?? 0) / 100,
    shadows: tone(own.shadows),
    lights: tone(own.lights),
    fade: (own.fade * part) / 100,
    sharpness: (look.sharpness ?? 0) / 100,
    vignette: Math.min(1, all("vignette")),
    blur: (look.blur ?? 0) / 100,
  };
}

// pixels a blur reaches in a picture this high
export const reachOf = (g: Grade, h: number) => g.blur * g.blur * h * 0.12;

// nothing in it changes the picture
export const isPlain = (look: Look | undefined) =>
  !look || Object.entries(look).every(([k, v]) => k === "amount" || !v);
