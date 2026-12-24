import { contrast } from "@arture/engine";
import type { DeckLook, SlideBrief } from "./deck";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)));
const best = (on: string, of: readonly string[]) =>
  of.toSorted((a, b) => contrast(b, on) - contrast(a, on))[0]!;

// words on each of the grounds of a deck, in one of its own colours where that can be read
export function inkOn(look: DeckLook, ground: SlideBrief["ground"]) {
  const { ink, ground: paper, second } = look.colours;
  const on = look.colours[ground];
  const own = best(on, ground === "ground" ? [ink] : [ink, paper, second]);
  return contrast(own, on) >= 4.5 ? own : best(on, ["#0b0b0b", "#ffffff"]);
}

// marks that can be told from the ground they stand on, and from each other
export function chartStyle(look: DeckLook, ground: SlideBrief["ground"]) {
  const { accent, support, second, ground: paper } = look.colours;
  const on = look.colours[ground];
  const ink = inkOn(look, ground);
  const seen = [accent, second, paper, ink].filter((c) => contrast(c, on) >= 1.9);
  const hot = seen[0] ?? ink;
  const quiet = [support, ...seen.slice(1), ink].find((c) => c !== hot && contrast(c, on) >= 1.3);
  return { ink, accent: hot, color: quiet ?? ink };
}

export function mendLook(look: DeckLook): DeckLook {
  return {
    ...look,
    colours: { ...look.colours, ink: inkOn(look, "ground") },
    margin: clamp(look.margin, 80, 140),
    titleSize: clamp(look.titleSize, 72, 120),
  };
}
