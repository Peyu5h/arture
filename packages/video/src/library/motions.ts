import type { LoopType, MotionType, Side } from "../model/style";

export const MOTION_GROUPS = ["Soft", "Lively", "Reveal", "Words"] as const;
interface Named {
  id: string;
  name: string;
  about: string;
  seconds: number;
}
export interface MotionStyle extends Named {
  group: (typeof MOTION_GROUPS)[number];
  type: MotionType;
  from?: Side;
}
const of = (
  group: MotionStyle["group"],
  name: string,
  type: MotionType,
  seconds: number,
  about: string,
  from?: Side,
): MotionStyle => ({
  id: name.toLowerCase().replaceAll(" ", "-"),
  name,
  group,
  type,
  seconds,
  about,
  ...(from && { from }),
});

// ways to arrive; each leaves the same way backwards. words can do the last ones, nothing else can
export const MOTIONS: readonly MotionStyle[] = [
  of("Soft", "Fade", "fade", 0.5, "Slowly there. It fits everything."),
  of("Soft", "Rise", "rise", 0.6, "Up a little into place."),
  of("Soft", "Blur", "blur", 0.6, "Out of focus, then sharp."),
  of("Soft", "Zoom in", "zoom", 0.6, "Small to full size, with weight."),
  of("Soft", "Zoom out", "shrink", 0.6, "Large and close, then settles back."),
  of("Lively", "Pop", "pop", 0.4, "A quick jump past full size and back."),
  of("Lively", "Slide from left", "slide", 0.5, "In from the left side.", "left"),
  of("Lively", "Slide from right", "slide", 0.5, "In from the right side.", "right"),
  of("Lively", "Slide up", "slide", 0.5, "In from below.", "down"),
  of("Lively", "Slide down", "slide", 0.5, "In from above.", "up"),
  of("Lively", "Bounce", "bounce", 0.9, "Falls in and bounces like a ball."),
  of("Lively", "Swing", "swing", 1, "Hangs from its top edge and swings to rest."),
  of("Lively", "Spin", "spin", 0.7, "Turns and grows into place."),
  of("Lively", "Roll", "roll", 0.8, "Rolls in from the side like a wheel."),
  of("Lively", "Jelly", "jelly", 0.9, "Wobbles as if it were soft. Playful."),
  of("Lively", "Flip", "flip", 0.6, "Turns to face you like a door."),
  of("Lively", "Tip up", "flip", 0.6, "Tips up from lying flat.", "down"),
  of("Lively", "Neon", "neon", 0.7, "Flickers on like a sign."),
  of("Reveal", "Reveal", "mask", 0.6, "Slides up from behind an edge that is not there."),
  of("Reveal", "Wipe", "wipe", 0.6, "Uncovered from one side to the other."),
  of("Reveal", "Wipe down", "wipe", 0.6, "Uncovered from top to bottom.", "up"),
  of("Reveal", "Circle", "iris", 0.7, "A circle that opens from the middle."),
  of("Reveal", "Curtain", "split", 0.7, "Opens from the middle to both sides."),
  of("Reveal", "Letterbox", "split", 0.7, "Opens from the middle up and down.", "up"),
  of("Reveal", "Blinds", "blinds", 0.7, "Slats that turn all at once."),
  of("Words", "Word by word", "words", 1, "Each word as it is said."),
  of("Words", "Type on", "type-on", 1, "Letters appear one after another."),
  of("Words", "Typewriter", "typewriter", 1.2, "Typed with a cursor."),
  of("Words", "Letters settle", "track", 0.8, "Wide apart, then together. Like a film title."),
  of("Words", "Count up", "count", 1.5, "A number runs up to its value."),
  of("Words", "Draw the line", "draw", 0.8, "Drawn from left to right."),
];

// what the ones that point somewhere, or change size, are called on the way out
export const LEAVING: Partial<Record<string, string>> = {
  "slide-from-left": "Slide to left",
  "slide-from-right": "Slide to right",
  "slide-up": "Slide down",
  "slide-down": "Slide up",
  "zoom-in": "Shrink away",
  "zoom-out": "Come closer",
  "tip-up": "Tip over",
  "count-up": "Count down",
};

const AXIS = ["left", "up"] as const;
const FOUR = ["left", "right", "up", "down"] as const;
// each kind once, with the sides it can come from; the first is what it does by itself
export const KINDS: Record<MotionType, { label: string; sides?: readonly Side[] }> = {
  fade: { label: "Fade" },
  rise: { label: "Rise" },
  slide: { label: "Slide", sides: FOUR },
  pop: { label: "Pop" },
  blur: { label: "Blur" },
  zoom: { label: "Zoom in" },
  shrink: { label: "Zoom out" },
  bounce: { label: "Bounce", sides: ["up", "down", "left", "right"] },
  swing: { label: "Swing" },
  spin: { label: "Spin" },
  roll: { label: "Roll", sides: ["left", "right"] },
  jelly: { label: "Jelly" },
  flip: { label: "Flip", sides: FOUR },
  neon: { label: "Neon" },
  mask: { label: "Reveal", sides: ["down", "up", "left", "right"] },
  wipe: { label: "Wipe", sides: FOUR },
  iris: { label: "Circle" },
  split: { label: "Curtain", sides: AXIS },
  blinds: { label: "Blinds", sides: FOUR },
  words: { label: "Word by word" },
  "type-on": { label: "Type on" },
  typewriter: { label: "Typewriter" },
  track: { label: "Letters settle" },
  count: { label: "Count up" },
  draw: { label: "Draw the line" },
};
// what only words can do
export const SPOKEN: ReadonlySet<MotionType> = new Set(
  MOTIONS.flatMap((m) => (m.group === "Words" ? [m.type] : [])),
);

export interface LoopStyle extends Named {
  group: "Loop";
  type: LoopType;
}
const loop = (name: string, type: LoopType, seconds: number, about: string): LoopStyle => ({
  id: type,
  group: "Loop",
  name,
  type,
  seconds,
  about,
});
export const LOOPS: readonly LoopStyle[] = [
  loop("Slow zoom", "zoom", 10, "In and out so slowly it is only felt. Brings photos to life."),
  loop("Pulse", "pulse", 3, "Breathes a little."),
  loop("Heartbeat", "heartbeat", 1.2, "Two beats and a rest. For a button or a price."),
  loop("Drift", "drift", 6, "Floats around its place."),
  loop("Bob", "bob", 3, "Up and down like a boat."),
  loop("Jump", "jump", 0.8, "Hops on the spot."),
  loop("Sway", "sway", 3, "Leans from side to side."),
  loop("Spin", "spin", 4, "Turns all the way round."),
  loop("Shake", "shake", 1.5, "Trembles. Look here."),
  loop("Blink", "blink", 1.5, "Goes and comes back."),
];
