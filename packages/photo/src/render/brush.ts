import type { Spot } from "../model/place";
import { COVER, PAINT } from "./brush-shaders";
import { type Gl, Pass } from "./gl";

export const MODES = [
  "paint",
  "erase",
  "clone",
  "lighten",
  "darken",
  "blur",
  "sharpen",
  "saturate",
  "desaturate",
  "run",
  // step by step, with a method of its own
  "smudge",
] as const;
export type Mode = (typeof MODES)[number];
export type Tip = Spot & { r: number };
export type How = {
  mode: Mode;
  // how much of it at most, 0 to 1
  amount: number;
  color?: readonly number[];
  // from which px of the picture a copy is taken, counted from the one it goes to
  from?: Spot;
  // a run of colours between two spots of the picture; the second colour may be see-through
  run?: { a: Spot; b: Spot; to: readonly number[]; round: boolean };
};

// made once, as a stroke should not wait for them
export const brushes = (gl: Gl) => ({ cover: new Pass(gl, COVER), paint: new Pass(gl, PAINT) });
export type Brushes = ReturnType<typeof brushes>;
