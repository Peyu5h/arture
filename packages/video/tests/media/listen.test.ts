import { expect, test } from "vitest";
import { HEARD_RATE, hear, levels, pieces, soundSpans, wav } from "../../src/media/listen";
import type { Pcm } from "../../src/media/pcm";
import { project } from "../model/fixture";

const collect = async <T>(it: AsyncIterable<T>) => {
  const out: T[] = [];
  for await (const x of it) out.push(x);
  return out;
};
const flat = (parts: Float32Array[]) => Float32Array.from(parts.flatMap((p) => [...p]));

// a tone at 48 kHz, or silence where `on` says so
const tone = (hz: number, on: (t: number) => boolean = () => true) =>
  async function* (from: number): AsyncGenerator<Pcm> {
    for (let s = Math.floor(from * 48_000); s < 48_000 * 60; s += 4800) {
      const p = Float32Array.from({ length: 4800 }, (_, i) => {
        const t = (s + i) / 48_000;
        return on(t) ? Math.sin(2 * Math.PI * hz * t) * 0.5 : 0;
      });
      yield { timestamp: s / 48_000, rate: 48_000, planes: [p, p] };
    }
  };
const loudest = (s: Float32Array) => s.reduce((a, v) => Math.max(a, Math.abs(v)), 0);

test("an edit is heard at 16 kHz without seams, and what is too high for it is taken out", async () => {
  const { tl, add } = project();
  add();
  const heard = async (hz: number) => flat(await collect(hear(tl.store.cut(), () => tone(hz))));
  const low = await heard(440);
  expect(low.length).toBe(HEARD_RATE * 10);
  let worst = 0;
  for (let i = 200; i < low.length - 200; i++)
    worst = Math.max(
      worst,
      Math.abs(low[i]! - 0.5 * Math.sin((2 * Math.PI * 440 * i) / HEARD_RATE)),
    );
  expect(worst).toBeLessThan(0.01);
  expect(loudest((await heard(11_000)).slice(200, -200))).toBeLessThan(0.02);
});

test("listening stops when asked", async () => {
  const { tl, add } = project();
  add();
  const stop = new AbortController();
  const run = async () => {
    for await (const _ of hear(tl.store.cut(), () => tone(440), stop.signal)) stop.abort();
  };
  await expect(run()).rejects.toThrow();
});

// seconds of sound where `on` says so, in one second parts
async function* sound(seconds: number, on: (t: number) => boolean) {
  for (let s = 0; s < seconds; s++)
    yield Float32Array.from({ length: HEARD_RATE }, (_, i) =>
      on(s + i / HEARD_RATE) ? Math.sin(i / 5) * 0.3 : 0,
    );
}

test("pieces end in a silence, follow each other exactly and leave out empty ones", async () => {
  // a breath at 7.5 and at 17, then nothing from 24 to 40
  const on = (t: number) => Math.abs(t - 7.5) > 0.2 && Math.abs(t - 17) > 0.2 && (t < 24 || t > 40);
  const all = await collect(pieces(sound(45, on), 10));
  expect(all[0]!.from).toBe(0);
  expect(all[1]!.from).toBeCloseTo(7.6, 1);
  expect(all[2]!.from).toBeCloseTo(17, 0);
  for (const [i, p] of all.entries()) {
    const long = p.samples.length / HEARD_RATE;
    expect(long).toBeLessThanOrEqual(10);
    if (i < 2) expect(all[i + 1]!.from).toBeCloseTo(p.from + long, 5);
    expect(levels(p.samples).some((l) => l > 0.1)).toBe(true);
  }
  const last = all.at(-1)!;
  expect(last.from + last.samples.length / HEARD_RATE).toBeCloseTo(45);
});

test("sound that never pauses is still cut", async () => {
  const all = await collect(
    pieces(
      sound(25, () => true),
      10,
    ),
  );
  expect(all.length).toBeGreaterThanOrEqual(3);
  expect(all.reduce((n, p) => n + p.samples.length, 0)).toBe(25 * HEARD_RATE);
});

test("the stretches with sound are found and short gaps are not", async () => {
  const on = (t: number) => (t > 1 && t < 3 && Math.abs(t - 2) > 0.1) || (t > 4.5 && t < 6);
  const spans = await soundSpans(sound(8, on));
  expect(spans.map((s) => s.map((n) => Math.round(n * 10) / 10))).toEqual([
    [1, 3],
    [4.5, 6],
  ]);
  expect(await soundSpans(sound(2, () => false))).toEqual([]);
});

test("a wav says what it holds", () => {
  const b = new DataView(wav(new Float32Array([0, 1, -1, 2])));
  expect(b.byteLength).toBe(52);
  expect(b.getUint32(24, true)).toBe(HEARD_RATE);
  expect(b.getUint32(40, true)).toBe(8);
  expect([44, 46, 48, 50].map((i) => b.getInt16(i, true))).toEqual([0, 32767, -32767, 32767]);
});
