import { describe, expect, it } from "vitest";
import { atRest, fadeAt, restAt } from "../../src";
import { mix, segments } from "../../src/media/mix";
import type { Stereo } from "../../src/media/pcm";
import { project } from "./fixture";

const PER = 1600;
const ones = async (_: unknown, __: number, n: number): Promise<Stereo> => [
  new Float32Array(n).fill(1),
  new Float32Array(n).fill(1),
];

describe("fades", () => {
  it("rise from nothing and fall to nothing in a straight line", () => {
    const c = { dur: 100, fadeIn: 10, fadeOut: 20 };
    expect([0, 5, 10, 50, 80, 90, 100].map((at) => fadeAt(c, at))).toEqual([
      0, 0.5, 1, 1, 1, 0.5, 0,
    ]);
    expect(fadeAt({ dur: 100, fadeIn: 0, fadeOut: 0 }, 0)).toBe(1);
  });

  it("still fit after the clip is trimmed shorter than both", () => {
    const c = { dur: 12, fadeIn: 10, fadeOut: 20 };
    expect([5, 10, 11, 12].map((at) => fadeAt(c, at))).toEqual([0.5, 1, 0.5, 0]);
    expect(fadeAt({ ...c, dur: 4 }, 4)).toBe(1);
  });

  it("stay at the outer ends when a clip is split", () => {
    const { tl, run, add } = project();
    const id = add({ props: { asset: "v", fadeIn: 12, fadeOut: 15 } });
    const r = run({ op: "split", id, at: 100, as: "tmp_b" });
    expect(tl.store.clip(id)).toMatchObject({ fadeIn: 12, fadeOut: 0 });
    expect(tl.store.clip(r.ids.tmp_b!)).toMatchObject({ fadeIn: 0, fadeOut: 15 });
    // the cut in the middle is not heard
    expect(segments(tl.store.cut())).toHaveLength(1);
  });

  it("are heard, the same in one piece or many", async () => {
    const { tl, add } = project();
    add({ dur: 60, props: { asset: "v", fadeIn: 30, fadeOut: 15, volume: 0.8 } });
    const list = segments(tl.store.cut());
    const [whole] = await mix(list, 0, 60 * PER, ones);
    expect(whole[15 * PER]).toBeCloseTo(0.4, 3);
    expect(whole[40 * PER]).toBeCloseTo(0.8, 3);
    expect(whole[Math.round(52.5 * PER)]).toBeCloseTo(0.4, 3);
    const parts = new Float32Array(60 * PER);
    for (let i = 0; i < parts.length; i += 777) {
      const n = Math.min(777, parts.length - i);
      parts.set((await mix(list, i, n, ones))[0], i);
    }
    expect(parts).toEqual(whole);
  });
});

describe("a clip at rest", () => {
  const text = (props: object) => {
    const { tl, add } = project();
    return tl.store.clip(add({ type: "text", dur: 60, props: { text: "Hi", ...props } }))!;
  };
  it("is past the longer of its fade and its entrance, and before it goes", () => {
    const c = text({ fadeIn: 5, enter: { type: "rise", dur: 12 }, fadeOut: 10 });
    expect(restAt(c)).toBe(12);
    expect([0, 11, 12, 49, 50, 80].map((at) => atRest(c, at))).toEqual([
      false,
      false,
      true,
      true,
      false,
      false,
    ]);
  });
  it("is the middle of one that is always coming or going", () => {
    const c = text({ enter: { type: "rise", dur: 40 }, exit: { type: "fade", dur: 40 } });
    expect(restAt(c)).toBe(30);
    expect(atRest(c, 30)).toBe(true);
    expect(atRest(c, 31)).toBe(false);
  });
});
