import { z } from "zod";
import { KINDS, SLIDE_KINDS } from "./deck-kinds";
import { FACES, ONE_WEIGHT } from "./faces";

const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const family = (all: readonly { family: string }[]) => z.enum(all.map((f) => f.family));
// faces that stay readable in a sentence
const LOUD = /poster|caps|futuristic|artful|script|handwriting|scrawl|condensed|mono/;
const TEXT_FACES = FACES.filter((f) => !ONE_WEIGHT.has(f.family) && !LOUD.test(f.feel));

// how a deck looks, decided once so slides drawn by different hands hold together
export const DeckLook = z.object({
  name: z.string().describe("1 to 3 plain words, how the client would point at it"),
  idea: z.string().describe("at most 25 words: the picture that runs through the deck"),
  colours: z.object({
    ground: Hex.describe("what most slides stand on"),
    ink: Hex.describe("words on it"),
    second: Hex.describe("the ground of the slides that break the rhythm"),
    accent: Hex.describe("the one signal"),
    support: Hex.describe("the quiet partner in charts and drawings"),
  }),
  display: family(FACES).describe("the typeface of titles and figures"),
  text: family(TEXT_FACES).describe("the typeface of everything else"),
  device: z
    .string()
    .describe("at most 60 words: the one thing that comes back, drawn exactly how and where"),
  photos: z.string().describe("at most 15 words: light, distance and colour all photos share"),
  margin: z.number().int().describe("px on every side, 80 to 140"),
  titleSize: z.number().int().describe("px, 72 to 120"),
  number: z.enum(["bottom right", "bottom left", "top right"]).describe("where page numbers stand"),
});
export type DeckLook = z.infer<typeof DeckLook>;

export const CHART_FORMS = ["columns", "bars", "line", "donut"] as const;
export const ChartData = z.object({
  form: z.enum(["none", ...CHART_FORMS]),
  unit: z.string().describe("written with each value, such as %, $M, km; empty for a bare count"),
  labels: z.array(z.string()).describe("one for each value: 1 to 3 words"),
  series: z.array(z.object({ name: z.string(), values: z.array(z.number()) })),
});
export type ChartData = z.infer<typeof ChartData>;

export const Slide = z.object({
  title: z.string().describe("the conclusion, 3 to 9 words"),
  message: z.string().describe("one sentence of at most 20 words the audience should remember"),
  kind: z.enum(SLIDE_KINDS),
  layout: z.string().describe("the name of one of the ways to lay out this kind"),
  facts: z.array(z.string()).describe("up to 5, each at most 12 words, as they stand on the slide"),
  chart: ChartData.describe("form none unless kind is chart"),
  picture: z
    .string()
    .describe(
      "at most 25 words: the one thing seen on it before a word is read, and how it is cut",
    ),
  photo: z.string().describe("2 to 6 words to search a photo by, or empty"),
  sample: z.boolean().describe("true when a number on it is a stand-in the client must replace"),
  notes: z.string().describe("what the speaker says, 2 to 4 sentences"),
});
export type Slide = z.infer<typeof Slide>;

export const Outline = z.object({
  title: z.string().describe("the name of the deck, 1 to 5 words"),
  audience: z.string().describe("who listens and what they want, at most 12 words"),
  slides: z.array(Slide),
});
export type Outline = z.infer<typeof Outline>;

// what stays with a page, so its slide can be made again long after the deck
export const SlideBrief = z.object({
  deck: z.object({ title: z.string(), audience: z.string() }),
  look: DeckLook,
  slide: Slide,
  // the ground it stands on
  ground: z.enum(["ground", "second", "accent"]),
});
export type SlideBrief = z.infer<typeof SlideBrief>;

export const MAX_SLIDES = 20;
const COUNT = "one two three four five six seven eight nine ten eleven twelve".split(" ");
const WORDS = new RegExp(
  `\\b(\\d{1,2}|${COUNT.join("|")})[\\s-]+(?:\\w+\\s+){0,2}?slides?\\b`,
  "i",
);
// the number of slides somebody asked for
export function slidesIn(brief: string) {
  const said = brief.match(WORDS)?.[1]?.toLowerCase();
  const n = said ? COUNT.indexOf(said) + 1 || Number(said) : 0;
  return n > 1 ? Math.min(n, MAX_SLIDES) : undefined;
}

const NONE: ChartData = { form: "none", unit: "", labels: [], series: [] };
// only data that can be drawn as it is
function mendChart({ form, unit, labels, series }: ChartData): ChartData {
  const whole = series
    .filter((s) => s.values.length === labels.length && s.values.every(Number.isFinite))
    .slice(0, 3);
  const values = whole.flatMap((s) => s.values);
  if (form === "none" || labels.length < 2 || !values.some((v) => v !== 0)) return NONE;
  const pie = whole.length === 1 && labels.length <= 6 && values.every((v) => v >= 0);
  const fits = form === "donut" ? pie : form === "line" ? labels.length > 2 : true;
  return { form: fits ? form : "columns", unit: unit.trim(), labels, series: whole };
}

// what a model gets wrong now and then in the words of a slide, and its numbers
export function mendWords(raw: Slide): Slide {
  const chart = mendChart(raw.chart);
  return {
    ...raw,
    title: raw.title.trim().replace(/(?<![.!?])[.:]$/, ""),
    facts: raw.facts
      .map((f) => f.trim())
      .filter(Boolean)
      .slice(0, 6),
    chart: raw.kind === "chart" ? chart : NONE,
    layout: raw.layout in KINDS[raw.kind].layouts ? raw.layout : "",
  };
}

// and in its place: the ends of a deck, a chart without numbers
export function mendSlide(raw: Slide, i: number, n: number): Slide {
  let { kind } = raw;
  if (i === 0) kind = "cover";
  else if (i === n - 1 && n > 2) kind = "closing";
  else if (kind === "cover" || kind === "closing") kind = "statement";
  else if (kind === "chart" && mendChart(raw.chart).form === "none")
    kind = raw.facts.length > 2 ? "points" : "statement";
  return mendWords({ ...raw, kind });
}
