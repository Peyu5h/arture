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

// how a mood moves. every number is eased towards, so one mood flows into the next
export type Pose = {
  // turns a second; its face goes round like a globe's
  spin: number;
  // how far the body is squeezed and stretched, and how often a second
  squash: number;
  beat: number;
  // how uneven its outline is
  wobble: number;
  lean: number;
  sink: number;
  // 1 open, 0 shut
  lid: number;
  // units of the 40 box; none follows the pointer
  gaze?: [number, number];
  // eyes that go round slowly, or along a line
  roam?: "round" | "across";
  // a push when the mood starts
  hop?: number;
};

const STILL = { spin: 0, squash: 0.012, beat: 0.35, wobble: 0.008, lean: 0, sink: 0, lid: 1 };

export const POSES: Record<Mood, Pose> = {
  idle: STILL,
  typing: { ...STILL, lean: 4, sink: 0.5, gaze: [0.4, 1.6] },
  thinking: { ...STILL, squash: 0.03, beat: 0.6, wobble: 0.03, roam: "round" },
  working: { ...STILL, spin: 0.62, squash: 0.075, beat: 1.24, wobble: 0.045 },
  looking: { ...STILL, squash: 0.02, beat: 0.5, wobble: 0.015, lean: -5, roam: "across" },
  asking: { ...STILL, lean: -10, gaze: [0.8, -1.2], hop: 0.5 },
  happy: { ...STILL, squash: 0.02, beat: 0.8, hop: 1 },
  sad: { ...STILL, lean: 7, sink: 1.8, lid: 0.55, gaze: [0, 1.4] },
  asleep: { ...STILL, squash: 0.03, beat: 0.22, sink: 0.8, lid: 0, gaze: [0, 0] },
};
