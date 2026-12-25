import type { TargetAndTransition } from "motion/react";

export type Mood =
  | "idle"
  | "typing"
  | "thinking"
  | "working"
  | "looking"
  | "asking"
  | "happy"
  | "sad"
  | "asleep";
// what it has in hand while it works
export type Held = "pencil" | "scissors" | "camera" | "film";

export const loop = (duration: number, repeat = Infinity) =>
  ({ duration, repeat, ease: "easeInOut" }) as const;
// off screen the loops stop: a new target replaces a repeating one, an absent target does not
export const REST: TargetAndTransition = {
  x: 0,
  y: 0,
  rotate: 0,
  scaleY: 1,
  transition: { duration: 0 },
};

// whole body; the canvas sits to the left of the dock, so work leans that way
export const BODY: Record<Mood, TargetAndTransition> = {
  // idle bobs a few times then rests; only work keeps it moving, so a waiting dock costs nothing
  idle: { y: [0, -1.4, 0], rotate: 0, scaleY: 1, transition: loop(3.2, 2) },
  typing: {
    y: 0.6,
    rotate: 4,
    scaleY: 0.97,
    transition: { type: "spring", stiffness: 300, damping: 18 },
  },
  thinking: { rotate: [-5, 5, -5], y: [0, -1, 0], scaleY: 1, transition: loop(1.8) },
  working: { y: [0, -2.4, 0], rotate: -7, scaleY: [1, 0.94, 1], transition: loop(0.55) },
  // bends over the page and goes along it
  looking: { rotate: [-9, 3, -9], x: [-1.2, 1.2, -1.2], y: 0.5, scaleY: 1, transition: loop(2.2) },
  asleep: { y: 0.6, rotate: 0, scaleY: [1, 0.96, 1], transition: loop(3.6, 3) },
  asking: {
    rotate: -11,
    y: [0, -3.5, 0],
    scaleY: 1,
    transition: { duration: 0.45, ease: "easeOut" },
  },
  happy: {
    y: [0, -7, 0, -2, 0],
    rotate: 0,
    scaleY: [1, 1.06, 0.9, 1],
    transition: { duration: 0.7, ease: "easeOut" },
  },
  sad: {
    y: 2,
    rotate: 7,
    scaleY: 0.95,
    transition: { type: "spring", stiffness: 120, damping: 14 },
  },
};

// the beret: tilts, bobs while working, lifts when happy, slips when sad
export const TIP: Record<Mood, TargetAndTransition> = {
  idle: { rotate: [-6, -2, -6], y: 0, transition: loop(3.2, 2) },
  typing: { rotate: 2, y: 0, transition: { duration: 0.3 } },
  thinking: { rotate: [-10, 4, -10], y: 0, transition: loop(1.8) },
  working: { rotate: [-12, -4, -12], y: [0, -1, 0], transition: loop(0.55) },
  looking: { rotate: [-8, 0, -8], y: 0, transition: loop(2.2) },
  asleep: { rotate: 9, y: 0.8, transition: { duration: 0.8 } },
  asking: { rotate: [0, 10, -8, -4], y: 0, transition: { duration: 0.6 } },
  happy: { rotate: [-6, -16, 8, -6], y: [0, -4, 0], transition: { duration: 0.7 } },
  sad: { rotate: 16, y: 1, transition: { duration: 0.5 } },
};

// where the pupils look when the mood decides (units of the 40 box); null follows the pointer
export const GAZE: Record<Mood, [number, number] | null> = {
  idle: null,
  typing: [0.4, 1.6],
  thinking: null,
  working: [-1.7, 0.9],
  looking: null,
  asleep: [0, 0],
  asking: [0.8, -1.2],
  happy: [0, 0],
  sad: [0, 1.4],
};
