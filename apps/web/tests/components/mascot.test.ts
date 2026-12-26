import { describe, expect, it } from "vitest";
import {
  type Body,
  hop,
  roll,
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
        if (POSES[to].roll) roll(b);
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

  it("faces its work the whole time, and turns over once when it is done", () => {
    const b = settled(wish("working"));
    const away = () => shape(b).eyes.every((e) => e.at.includes("scale(0 "));
    for (let i = 0; i < 240; i++) {
      step(b, wish("working"), 1 / 60);
      expect(away()).toBe(false);
    }
    hop(b, 1);
    roll(b);
    let hidden = 0;
    for (let i = 0; i < 180; i++) {
      step(b, wish("happy"), 1 / 60);
      if (away()) hidden++;
    }
    expect(hidden).toBeGreaterThan(5);
    expect(Math.abs(Math.sin(b.turn))).toBeLessThan(0.03);
    expect(Math.cos(b.turn)).toBeGreaterThan(0.99);
    expect(b.up).toBe(0);
    expect(Math.abs(b.give)).toBeLessThan(0.01);
  });
});
