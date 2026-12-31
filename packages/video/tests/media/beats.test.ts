import { expect, it } from "vitest";
import { beatsOf } from "../../src/media/beats";

// hits that ring out, with quieter ones between them, over a steady tune
function drums(bpm: number, seconds: number, first = 0.3) {
  const out = new Uint8Array(seconds * 100).fill(30);
  const hit = (at: number, loud: number) => {
    for (let i = 0; i < 20; i++) {
      const k = Math.round(at * 100) + i;
      if (k < out.length) out[k] = Math.max(out[k]!, loud * 0.8 ** i);
    }
  };
  for (let t = first; t < seconds; t += 60 / bpm) {
    hit(t, 230);
    hit(t + 30 / bpm, 90);
  }
  return out;
}

// very fast music is felt at half its speed, on every other beat
it.each([
  [84, 84],
  [100, 100],
  [128, 128],
  [160, 80],
])("finds the beats at %i a minute", (bpm, felt) => {
  const beats = beatsOf(drums(bpm, 20));
  const step = 60 / felt;
  expect(beats.length).toBeGreaterThanOrEqual(Math.floor(19 / step) - 1);
  for (const b of beats) {
    const off = ((b - 0.3) * bpm) / 60;
    expect(Math.abs(off - Math.round(off)) * (60 / bpm)).toBeLessThan(0.05);
  }
});

it("finds none where nothing beats", () => {
  expect(beatsOf(new Uint8Array(2000))).toEqual([]);
  expect(beatsOf(new Uint8Array(2000).fill(90))).toEqual([]);
  expect(beatsOf(drums(120, 2))).toEqual([]);
});
