import { describe, expect, it } from "vitest";
import {
  type Clip,
  eased,
  keyed,
  keyTimes,
  type Prop,
  retimed,
  toggled,
  unkeyed,
  valueAt,
} from "../../src";
import { segments } from "../../src/media/mix";
import { project } from "./fixture";

const k = (at: number, value: number, ease = "linear") => ({ at, value, ease });

function moving(keys: Record<string, unknown>, dur = 100) {
  const p = project();
  const id = p.add({ dur, props: { asset: "v", in: 50, keys } });
  const clip = (which = id) => p.tl.store.clip(which)!;
  const set = (props: Partial<Clip>) => p.run({ op: "update", id, props });
  return { ...p, id, clip, set };
}
const curve = (c: Clip, prop: Prop, from = 0, to = c.dur) =>
  Array.from({ length: to - from }, (_, i) => valueAt(c, prop, from + i));

describe("values between keys", () => {
  it("hold before the first and after the last, and run straight in between", () => {
    const c = moving({ x: [k(10, 0), k(20, 100)] }).clip();
    expect([0, 10, 12.5, 15, 20, 99].map((at) => valueAt(c, "x", at))).toEqual([
      0, 0, 25, 50, 100, 100,
    ]);
    expect(valueAt(c, "y", 15)).toBe(0);
  });

  it("follow the ease of the key they leave", () => {
    const at = (ease: string, t: number) =>
      valueAt(moving({ x: [k(0, 0, ease), k(10, 1)] }).clip(), "x", t);
    expect(at("in", 5)).toBeCloseTo(0.125);
    expect(at("out", 5)).toBeCloseTo(0.875);
    expect(at("in-out", 5)).toBeCloseTo(0.5);
    expect(at("in-out", 2)).toBeLessThan(0.1);
    expect([at("hold", 9.9), at("hold", 10)]).toEqual([0, 1]);
  });

  it("are read in order with one for each time, however they were written", () => {
    const c = moving({ x: [k(20, 5), { at: 0, value: 1 }, k(20, 7)] }).clip();
    expect(c.keys).toEqual({ x: [k(0, 1), k(20, 7)] });
  });
});

describe("writing keys", () => {
  it("turns a change into a key only for what has keys", () => {
    const { clip } = moving({ x: [k(0, 0, "in-out")] });
    expect(keyed(clip(), { x: 40, y: 9 }, 30)).toEqual({
      y: 9,
      keys: { x: [k(0, 0, "in-out"), k(30, 40, "in-out")] },
    });
    expect(keyed(clip(), { y: 9 }, 30)).toEqual({ y: 9 });
  });

  it("adds a key with the value there, and the last one to go leaves its value", () => {
    const { clip, set } = moving({ x: [k(0, 0), k(10, 100)] });
    set(toggled(clip(), "x", 5));
    expect(clip().keys).toEqual({ x: [k(0, 0), k(5, 50), k(10, 100)] });
    for (const at of [0, 10, 5]) set(toggled(clip(), "x", at));
    expect(clip()).toMatchObject({ x: 50 });
    expect(clip().keys).toBeUndefined();
  });

  it("moves, eases and removes everything at one time together", () => {
    const { clip, set } = moving({ x: [k(0, 0), k(10, 1)], opacity: [k(10, 0.5), k(20, 1)] });
    expect(keyTimes(clip())).toEqual([0, 10, 20]);
    set(retimed(clip(), 10, 15));
    set(eased(clip(), 15, "hold"));
    expect(clip().keys).toEqual({
      x: [k(0, 0), k(15, 1, "hold")],
      opacity: [k(15, 0.5, "hold"), k(20, 1)],
    });
    set(retimed(clip(), 15, 20));
    expect(keyTimes(clip())).toEqual([0, 20]);
    set(unkeyed(clip(), 20));
    expect(clip()).toMatchObject({ opacity: 0.5, keys: { x: [k(0, 0)] } });
    expect(clip().keys).not.toHaveProperty("opacity");
  });

  it("is refused where it would do nothing or mean nothing", () => {
    const { run, id } = moving({ x: [k(0, 0)] });
    const bad = (props: Record<string, unknown>) =>
      run({ op: "update", id, props }).errors[0]?.message;
    expect(bad({ x: 5 })).toContain("x follows its keys");
    expect(bad({ keys: { opacity: [k(0, 3)] } })).toContain("keys.opacity");
    expect(bad({ keys: { colour: [k(0, 3)] } })).toContain("colour");
    expect(bad({ keys: null })).toBeUndefined();
  });
});

describe("cutting a clip that moves", () => {
  const keys = {
    x: [k(0, 0, "in-out"), k(60, 600, "out"), k(90, 0)],
    opacity: [k(50, 0.2, "hold"), k(70, 1)],
    scale: [k(80, 2), k(95, 3)],
    volume: [k(20, 0), k(80, 1)],
  };
  for (const at of [1, 20, 50, 60, 75, 90, 99])
    it(`looks the same after a split at ${at}`, () => {
      const { run, id, clip } = moving(keys);
      const before = clip();
      const r = run({ op: "split", id, at, as: "tmp_b" });
      for (const prop of ["x", "opacity", "scale", "volume"] as const) {
        const both = [...curve(clip(), prop), ...curve(clip(r.ids.tmp_b), prop)];
        curve(before, prop).forEach((v, i) => {
          expect(both[i]).toBeCloseTo(v, 9);
        });
      }
    });

  it("keeps no more of the motion than each half shows", () => {
    const { run, id, clip } = moving(keys);
    const r = run({ op: "split", id, at: 70, as: "tmp_b" });
    // one key past the cut carries the curve on; what stands still is a plain value again
    expect(clip().keys).toEqual({
      x: keys.x,
      opacity: [keys.opacity[0], keys.opacity[1]],
      volume: keys.volume,
    });
    expect(clip()).toMatchObject({ scale: 2 });
    expect(clip(r.ids.tmp_b).keys).toEqual({
      x: [k(-10, 600, "out"), k(20, 0)],
      opacity: [k(0, 1)],
      scale: [k(10, 2), k(25, 3)],
      volume: [k(-50, 0), k(10, 1)],
    });
  });

  it("keeps keys on their picture through trims, and comes back when trimmed out again", () => {
    const { tl, run, id, clip } = moving(keys);
    const before = clip();
    run({ op: "trim", id, edge: "start", to: 30 });
    expect(clip().start).toBe(30);
    expect(curve(clip(), "x")).toEqual(curve(before, "x", 30));
    run({ op: "trim", id, edge: "start", to: 40, ripple: true });
    expect(clip().start).toBe(30);
    expect(curve(clip(), "x")).toEqual(curve(before, "x", 40));
    run({ op: "trim", id, edge: "start", to: -10, ripple: true });
    expect(clip().keys).toEqual(before.keys);
    for (let i = 0; i < 3; i++) tl.history.undo();
    expect(clip()).toEqual(before);
  });
});

it("is heard: volume follows its keys, and a split does not interrupt it", () => {
  const { tl, run, id } = moving({ volume: [k(0, 0), k(100, 1)] });
  run({ op: "split", id, at: 40 });
  const heard = segments(tl.store.cut());
  expect(heard).toHaveLength(1);
  for (const f of [0, 25, 40, 80]) expect(heard[0]!.gain(f * 1600)).toBeCloseTo(f / 100, 6);
});
