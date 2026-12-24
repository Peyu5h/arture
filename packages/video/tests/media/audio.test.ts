import { describe, expect, it } from "vitest";
import { applyOps } from "../../src";
import { mix, segments } from "../../src/media/mix";
import { type Pcm, PcmReader, RATE, resample } from "../../src/media/pcm";
import { project } from "../model/fixture";

const HZ = 440;
const wave = (t: number) => Math.sin(2 * Math.PI * HZ * t);

// a sine at `rate` in 1024 sample chunks; webm rounds their times to a millisecond
function sine(rate: number, seconds: number, webm = false) {
  const log: number[] = [];
  const source = async function* (from: number): AsyncGenerator<Pcm> {
    log.push(from);
    const total = rate * seconds;
    for (let s = Math.floor((from * rate) / 1024) * 1024; s < total; s += 1024) {
      const p = new Float32Array(Math.min(1024, total - s));
      for (let i = 0; i < p.length; i++) p[i] = wave((s + i) / rate);
      const t = s / rate;
      yield { timestamp: webm ? Math.round(t * 1000) / 1000 : t, rate, planes: [p, p] };
    }
  };
  return { source, log };
}

const worst = (got: Float32Array, from: number) => {
  let e = 0;
  for (let i = 0; i < got.length; i++) e = Math.max(e, Math.abs(got[i]! - wave((from + i) / RATE)));
  return e;
};

describe("PcmReader", () => {
  for (const rate of [48_000, 44_100, 22_050])
    it(`reads ${rate} Hz as 48 kHz with no seams between reads`, async () => {
      const { source, log } = sine(rate, 3, true);
      const r = new PcmReader(source);
      for (let from = 0; from < RATE * 2; from += 4800) {
        const [l] = await r.read(from, 4800);
        // the first samples have nothing before them to interpolate from
        expect(worst(from ? l : l.slice(4), from ? from : 4)).toBeLessThan(0.012);
      }
      expect(log).toEqual([0]);
      r.close();
    });

  it("seeks back and far ahead, and is silent past the end", async () => {
    const { source, log } = sine(44_100, 10);
    const r = new PcmReader(source);
    await r.read(0, 480);
    expect(worst((await r.read(RATE * 8, 480))[0], RATE * 8)).toBeLessThan(0.05);
    expect(worst((await r.read(RATE, 480))[0], RATE)).toBeLessThan(0.05);
    expect(log).toEqual([0, 8, 1]);
    const [l] = await r.read(RATE * 12, 480);
    expect(Math.max(...l)).toBe(0);
  });

  it("keeps a bounded window however far it reads", async () => {
    const { source } = sine(48_000, 60);
    const r = new PcmReader(source);
    for (let from = 0; from < RATE * 50; from += 48_000) await r.read(from, 48_000);
    const held = (r as unknown as { chunks: unknown[] }).chunks.length;
    expect(held * 1024).toBeLessThan(48_000 * 1.2);
  });
});

it("copies when no resampling is needed", () => {
  const out = new Float32Array(3);
  resample(Float32Array.from([1, 2, 3, 4, 5]), 1, 1, out);
  expect([...out]).toEqual([2, 3, 4]);
});

describe("segments", () => {
  it("joins the halves of a split and drops what is silent", () => {
    const { tl, run, add } = project();
    const v = add({ dur: 90 });
    run({ op: "split", id: v, at: 30, as: "tmp_r" });
    const [one, ...rest] = segments(tl.store.cut());
    expect(one).toMatchObject({ key: "v:0", asset: "v", start: 0, end: 90 * 1600, offset: 0 });
    expect(one!.gain(10)).toBe(1);
    expect(rest).toEqual([]);
    const song = add({ type: "audio", props: { asset: "a", in: 60, volume: 0.5 }, dur: 30 });
    run({ op: "track", id: "video-1", props: { muted: true } });
    const [heard] = segments(tl.store.cut());
    expect(heard).toMatchObject({ asset: "a", offset: 60 * 1600 });
    expect(heard!.gain(10)).toBe(0.5);
    applyOps(tl, { label: "x", ops: [{ op: "update", id: song, props: { volume: 0 } }] });
    expect(segments(tl.store.cut())).toEqual([]);
  });
});

describe("mix", () => {
  const seg = {
    key: "k",
    asset: "a",
    start: 1000,
    end: 3000,
    offset: 0,
    speed: 1,
    gain: () => 0.5,
  };
  const ones = async (_: unknown, __: number, n: number) =>
    [new Float32Array(n).fill(1), new Float32Array(n).fill(1)] as [Float32Array, Float32Array];

  it("adds clips at their volume, softens their ends and is silent around them", async () => {
    const [l] = await mix([seg], 0, 4000, ones);
    expect(l[999]).toBe(0);
    expect(l[1000]).toBeLessThan(0.01);
    expect(l[2000]).toBe(0.5);
    expect(l[2999]).toBeLessThan(0.01);
    expect(l[3000]).toBe(0);
  });

  it("gives the same samples whatever size it is asked for", async () => {
    const [whole] = await mix([seg], 0, 4000, ones);
    const parts = new Float32Array(4000);
    for (let i = 0; i < 4000; i += 500) parts.set((await mix([seg], i, 500, ones))[0], i);
    expect(parts).toEqual(whole);
  });

  it("never leaves the range speakers take", async () => {
    const loud = { ...seg, gain: () => 2 };
    const [l] = await mix([loud, loud], 0, 4000, ones);
    expect(Math.max(...l)).toBe(1);
  });
});
