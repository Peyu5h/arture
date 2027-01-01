import type { Design } from "../designs";
import { colorOf, DESIGN, PAPER } from "../designs";
import type { Resume } from "../model";
import type { Measure, Run } from "./text";

export const INK = "#1b1b1b";
export const SOFT = "#5c5c5c";
export const HAIR = "#c9c9c9";

// everything a part needs to draw itself. tight runs from -1, as wide as it goes, to 1
export type Kit = {
  r: Resume;
  d: Design;
  m: Measure;
  w: number;
  h: number;
  x: number;
  y: number;
  size: number;
  color: string;
  lead: number;
  // room between things, in points of the design
  air: (n: number) => number;
  text: (s: string, more?: Partial<Run>) => Run;
};
export function kitOf(r: Resume, m: Measure, tight = 0): Kit {
  const d = DESIGN[r.look.design];
  const [w, h] = PAPER[r.look.paper];
  const over = Math.max(0, tight);
  const wide = Math.max(0, -tight);
  const size = d.size * r.look.size * (1 - 0.14 * over + 0.04 * wide);
  const air = r.look.air * (1 - 0.5 * over + 0.75 * wide);
  const edge = 1 - 0.28 * over;
  return {
    r,
    d,
    m,
    w,
    h,
    size,
    x: d.margin[0] * edge,
    y: d.margin[1] * edge,
    color: colorOf(r),
    lead: d.lead * (1 - 0.1 * over + 0.08 * wide),
    air: (n) => n * air * (size / d.size),
    text: (text, more) => ({ text, font: d.body, size, color: INK, ...more }),
  };
}

// a colour thinned out with white
export const pale = (hex: string, part: number) =>
  `#${[1, 3, 5]
    .map((i) => Math.round(255 - (255 - Number.parseInt(hex.slice(i, i + 2), 16)) * part))
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;
