import { expect, it } from "vitest";
import { Cleaner, Noise } from "../../src/media/clean";
import { RATE, type Stereo } from "../../src/media/pcm";

// a tone that speaks for half a second and rests for half, with or without a hiss over it
function sound(seconds: number, hiss: number): Stereo {
  let seed = 1;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  const one = (k: number) =>
    Float32Array.from({ length: seconds * RATE }, (_, i) => {
      const on = (i / RATE) % 1 < 0.5 ? 1 : 0;
      return on * k * Math.sin((2 * Math.PI * 440 * i) / RATE) + random() * hiss;
    });
  return [one(0.4), one(0.2)];
}
function through(s: Stereo, noise: Float32Array, piece: number): Stereo {
  const cleaner = new Cleaner(noise);
  const parts: Stereo[] = [];
  for (let i = 0; i < s[0].length; i += piece)
    parts.push(cleaner.push([s[0].slice(i, i + piece), s[1].slice(i, i + piece)]));
  parts.push(cleaner.end());
  return [0, 1].map((ch) => Float32Array.from(parts.flatMap((p) => [...p[ch]!]))) as Stereo;
}
const level = (a: Float32Array, from: number, to: number) => {
  const part = a.subarray(from * RATE, to * RATE);
  return 20 * Math.log10(Math.sqrt(part.reduce((x, v) => x + v * v, 0) / part.length) + 1e-9);
};

it("takes a hiss out of the pauses and leaves the voice as loud as it was", () => {
  const dirty = sound(4, 0.02);
  const noise = new Noise();
  noise.listen(dirty);
  const clean = through(dirty, noise.profile(), 5000);
  expect(clean[0].length).toBe(dirty[0].length);
  expect(level(dirty[0], 1.7, 1.9) - level(clean[0], 1.7, 1.9)).toBeGreaterThan(15);
  expect(Math.abs(level(dirty[0], 2.1, 2.4) - level(clean[0], 2.1, 2.4))).toBeLessThan(0.3);
  // each side keeps its place
  expect(level(clean[0], 2.1, 2.4) - level(clean[1], 2.1, 2.4)).toBeCloseTo(6, 0);
});

it("gives sound without noise back as it was, whatever the pieces", () => {
  const s = sound(1, 0);
  const none = new Float32Array(1025);
  for (const piece of [480, 48_000]) {
    const [l] = through(s, none, piece);
    let worst = 0;
    for (let i = 2048; i < l.length - 2048; i++)
      worst = Math.max(worst, Math.abs(l[i]! - s[0][i]!));
    // what is lost is the thump of the voice starting, below any voice
    expect(worst).toBeLessThan(0.03);
  }
});
