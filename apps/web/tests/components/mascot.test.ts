import { describe, expect, it } from "vitest";
import {
  type Body,
  hop,
  settled,
  shape,
  step,
  type Wish,
} from "../../../../packages/ui/src/agent/mascot-body";
import { type Mood, POSES } from "../../../../packages/ui/src/agent/mascot-moods";

const wish = (mood: Mood): Wish => ({
  pose: POSES[mood],
  smile: mood === "happy",
  lens: mood === "looking",
  gaze: POSES[mood].gaze ?? [0, 0],
  breath: 1,
  blink: 1,
});
const numbers = (b: Body) => {
  const s = shape(b);
  return [s.body, s.hat, s.outline, ...s.eyes.map((e) => `${e.at} ${e.open}`)]
    .join(" ")
    .match(/-?\d+(\.\d+)?/g)!
    .map(Number);
};

describe("mascot", () => {
  const moods = Object.keys(POSES) as Mood[];

  it("never jumps, whatever mood comes after whatever other", () => {
    let worst = 0;
    for (const from of moods)
      for (const to of moods) {
        const b = settled(wish(from));
        for (let i = 0; i < 97; i++) step(b, wish(from), 1 / 60);
        let was = numbers(b);
        if (POSES[to].hop) hop(b, POSES[to].hop);
        for (let i = 0; i < 120; i++) {
          step(b, wish(to), 1 / 60);
          const now = numbers(b);
          worst = Math.max(worst, ...now.map((v, k) => Math.abs(v - was[k]!)));
          was = now;
        }
      }
    // units of a 40 box in one frame
    expect(worst).toBeLessThan(2.2);
  });

  it("goes round while it works and faces us again when it is done", () => {
    const b = settled(wish("working"));
    let hidden = 0;
    for (let i = 0; i < 240; i++) {
      step(b, wish("working"), 1 / 60);
      if (shape(b).eyes.every((e) => e.at.includes("scale(0 "))) hidden++;
    }
    expect(hidden).toBeGreaterThan(10);
    for (let i = 0; i < 180; i++) step(b, wish("happy"), 1 / 60);
    expect(Math.abs(Math.sin(b.turn))).toBeLessThan(0.03);
    expect(Math.cos(b.turn)).toBeGreaterThan(0.99);
    expect(b.up).toBe(0);
    expect(Math.abs(b.give)).toBeLessThan(0.01);
  });
});
