import type { Ink } from "./pen.ts";

// where a piece belongs on a page. the design agent chooses by these words
export const USES = [
  "corner decoration",
  "border or garland",
  "wreath around words",
  "spot illustration",
  "frame",
  "holder for pictures",
  "label behind words",
  "background texture",
  "background scene",
  "party decoration",
] as const;
type About = { name: string; tags: string; use: (typeof USES)[number]; w: number; h: number };
// one colour, chosen on the page, or drawn in its own
export type Art = About & ({ ink: Ink } | { paint: [fill: string, ink: Ink][] });
