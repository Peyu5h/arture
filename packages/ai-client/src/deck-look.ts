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

// looks of ours, for when the art director does not answer
const HOUSE: DeckLook[] = [
  {
    name: "Ink on bone",
    idea: "A printed report with one red pencil going through it.",
    colours: {
      ground: "#f1ede4",
      ink: "#171512",
      second: "#171512",
      accent: "#d8371f",
      support: "#a89f8d",
    },
    display: "Bricolage Grotesque",
    text: "Bricolage Grotesque",
    device:
      "One hand-drawn red pencil stroke, a path 10px thick with round ends, that underlines, circles or points at the thing that matters on the slide. Exactly one on every slide.",
    photos: "Black and white, grainy, close, lit from one side",
    margin: 110,
    titleSize: 92,
    number: "bottom right",
  },
  {
    name: "Bottle green",
    idea: "Deep green rooms with one yellow lamp that moves through them.",
    colours: {
      ground: "#12352b",
      ink: "#f3efe2",
      second: "#f3efe2",
      accent: "#f2b632",
      support: "#5f8f7c",
    },
    display: "Instrument Serif",
    text: "DM Sans",
    device:
      "One solid yellow circle, 120px across, that sits lower and further right on every slide and is full size, 700px, on the last one.",
    photos: "Low warm light, deep greens and shadows, seen from the side",
    margin: 120,
    titleSize: 108,
    number: "bottom left",
  },
  {
    name: "Tomato block",
    idea: "Flat blocks of printed colour that slide against each other.",
    colours: {
      ground: "#fbf7f0",
      ink: "#22140f",
      second: "#e2472b",
      accent: "#1f3fae",
      support: "#f0b7a4",
    },
    display: "Archivo Black",
    text: "Archivo",
    device:
      "One flat block in the second colour, 90px wide and as tall as the slide, on the left edge; it grows 90px wider from slide to slide where the layout leaves room.",
    photos: "Hard daylight, strong shadows, one thing in the frame",
    margin: 130,
    titleSize: 84,
    number: "bottom right",
  },
];

// the next one of ours, passing over those the person has seen
export const houseLook = (seen: readonly string[] = []): DeckLook =>
  HOUSE.find((l) => !seen.some((s) => s.startsWith(l.name))) ?? HOUSE[seen.length % HOUSE.length]!;
