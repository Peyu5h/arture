import type { Transition } from "../../model/schema";
import type { Side } from "../../model/style";
import type { Kit, Part } from "../kit";
import type { PhotoName } from "./photos";

export interface Shot {
  photo: PhotoName;
  // what belongs in its place
  slot: string;
  seconds: number;
  cut?: readonly [Transition["type"], seconds: number, from?: Transition["from"]];
  // the way the camera goes: closer, away, or along
  move?: "in" | "out" | "left" | "right";
  // where its middle is, in parts of the frame, and its size when 1 fits all of it in
  place?: { x: number; y?: number; scale?: number };
  enter?: { type: "slide" | "fade"; seconds: number; from?: Side };
  fadeOut?: number;
}
interface When {
  at: number;
  seconds: number;
}
// a title of the library with other words, or words of its own
export type Say = When &
  ({ title: string; words?: readonly string[]; to?: { x: number; y: number } } | { parts: Part[] });
export interface Plan {
  background?: string;
  shots: Shot[];
  // over the shots, for words to be read on; from 0 to 1
  dim?: number;
  says: Say[];
  music: readonly [sound: string, volume: number];
  effects?: readonly (readonly [sound: string, at: number, volume: number])[];
}
export type PlanOf = (k: Kit) => Plan;
