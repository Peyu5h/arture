import { contrast } from "@arture/engine";
import type { DeckLook, Slide, SlideBrief } from "./deck";
import { layoutsOf, type Shape } from "./deck-kinds";

const shapeOf = (s: Slide): Shape | undefined => layoutsOf(s.kind)[s.layout]?.shape;

// a layout for one slide that neither neighbour has, the wished one first and those it has had last
function layoutFor(slide: Slide, beside: (Shape | undefined)[], had: readonly string[]) {
  const all = layoutsOf(slide.kind);
  const cost = (id: string) =>
    (beside.includes(all[id]!.shape) ? 8 : 0) +
    (had.includes(id) ? 4 : 0) +
    (all[id]!.photo && !slide.photo ? 2 : 0) +
    (id === slide.layout ? 0 : 1);
  return Object.keys(all).toSorted((a, b) => cost(a) - cost(b))[0]!;
}

// no two slides next to each other have their weight in the same place
export function arrange(slides: readonly Slide[]): Slide[] {
  const out: Slide[] = [];
  for (const s of slides) {
    const before = out.at(-1);
    const had = out.filter((o) => o.kind === s.kind).map((o) => o.layout);
    out.push({ ...s, layout: layoutFor(s, [before && shapeOf(before)], had) });
  }
  return out;
}

// the same words laid out another way
export function shuffled(slides: readonly Slide[], i: number): Slide {
  const s = slides[i]!;
  const beside = [slides[i - 1], slides[i + 1]].map((x) => x && shapeOf(x));
  const ids = Object.keys(layoutsOf(s.kind));
  // round and round through all of them, passing over what a neighbour has while there is a choice
  const next = ids.map((_, k) => ids[(ids.indexOf(s.layout) + 1 + k) % ids.length]!).slice(0, -1);
  const free = next.filter((id) => !beside.includes(layoutsOf(s.kind)[id]!.shape));
  return { ...s, layout: free[0] ?? next[0] ?? s.layout };
}

// one with a photo to every edge
const covered = (s: Slide) => !!s.photo && shapeOf(s) === "full";

type Ground = SlideBrief["ground"];
const LOUD = new Set<Slide["kind"]>(["statement", "number", "quote", "agenda", "closing"]);
// which colour owns each slide: mostly one, broken by another now and then, and by the accent once
export function grounds(slides: readonly Slide[]): Ground[] {
  const out: Ground[] = [];
  slides.forEach((s, i) => {
    const plain = out.slice(-3).every((g) => g === "ground") && i > 3;
    const loud = LOUD.has(s.kind) || shapeOf(s) === "type" || plain;
    out.push(loud && out.at(-1) !== "second" ? "second" : "ground");
  });
  // the surprise comes late, where attention sinks
  const from = Math.floor(slides.length * 0.5);
  const at = slides.findIndex(
    (s, i) =>
      i >= from &&
      i < slides.length - 1 &&
      !layoutsOf(s.kind)[s.layout]?.photo &&
      s.kind !== "chart",
  );
  if (slides.length > 5 && at > 0) out[at] = "accent";
  // under a photo nobody sees the ground, so the break has to be on another slide
  else if (
    slides.length > 3 &&
    at > 0 &&
    !out.some((g, i) => g !== "ground" && !covered(slides[i]!))
  )
    out[at] = "second";
  return out;
}

// words over a photo that fills the slide are light on dark: a photo that fades into a light
// ground turns to fog
export function groundUnder(slide: Slide, look: DeckLook, ground: Ground): Ground {
  if (!covered(slide)) return ground;
  const { colours: c } = look;
  return contrast(c.ground, "#ffffff") > contrast(c.second, "#ffffff") ? "ground" : "second";
}
