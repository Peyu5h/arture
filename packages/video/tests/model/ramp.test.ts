import { describe, expect, it } from "vitest";
import {
  endOf,
  goneAt,
  meanOf,
  Ramp,
  rampBack,
  rampWithin,
  sourceAt,
  speedAt,
  timelineAt,
  whenGone,
} from "../../src";
import { RAMPS } from "../../src/library";
import { segments } from "../../src/media/mix";
import { project } from "./fixture";

const video = (tl: ReturnType<typeof project>["tl"], id: string) => {
  const c = tl.store.clip(id)!;
  if (c.type !== "video") throw new Error("not a video");
  return c;
};
const all = RAMPS.map((r) => [r.name, r.points] as const);
const parts = Array.from({ length: 41 }, (_, i) => i / 40);

describe("a speed that changes", () => {
  it.each(all)("%s goes through all of the source, never back", (_, r) => {
    expect(goneAt(r, 0)).toBe(0);
    expect(goneAt(r, 1)).toBeCloseTo(1, 9);
    let last = -1;
    for (const t of parts) {
      expect(goneAt(r, t)).toBeGreaterThan(last);
      last = goneAt(r, t);
      expect(whenGone(r, last)).toBeCloseTo(t, 9);
    }
  });

  it.each(all)("%s is as fast at each point as it says", (_, r) => {
    for (const t of [0.05, 0.33, 0.55, 0.9]) {
      const by = (goneAt(r, t + 1e-5) - goneAt(r, t - 1e-5)) / 2e-5;
      expect(by * meanOf(r)).toBeCloseTo(speedAt(r, t), 2);
    }
  });

  it("fills in the ends and puts the points in order", () => {
    const r = Ramp.parse([
      { at: 0.8, speed: 2 },
      { at: 0.2, speed: 1 },
    ]);
    expect(r.map((p) => p.at)).toEqual([0, 0.2, 0.8, 1]);
  });

  it("does not gather points when it is trimmed again and again", () => {
    let r: Ramp = RAMPS[2]!.points;
    for (let i = 0; i < 50; i++) r = rampWithin(r, 0, i % 2 ? 0.98 : 1.03);
    expect(r.length).toBeLessThan(10);
  });

  it("turns round with the clip", () => {
    const r = RAMPS[0]!.points;
    for (const t of parts) expect(speedAt(rampBack(r), t)).toBeCloseTo(speedAt(r, 1 - t), 9);
  });
});

describe("a clip with one", () => {
  const ramped = (n = 2) => {
    const p = project();
    const id = p.add({ dur: 200 });
    const after = p.add({ dur: 40 });
    const r = p.run({ op: "ramp", id, points: RAMPS[n]!.points, ripple: true });
    expect(r.errors).toEqual([]);
    return { ...p, id, after };
  };

  it("shows the same part of the source, and what follows comes along", () => {
    const { tl, id, after } = ramped();
    const c = video(tl, id);
    expect(sourceAt(c, c.start)).toBe(0);
    expect(sourceAt(c, endOf(c))).toBeCloseTo(200, -0.5);
    expect(tl.store.clip(after)!.start).toBe(endOf(c));
    expect(timelineAt(c, sourceAt(c, 31))).toBeCloseTo(31, 6);
  });

  it("shows the same pictures when it is cut or trimmed", () => {
    for (const n of RAMPS.keys()) {
      const { tl, run, id } = ramped(n);
      const was = video(tl, id);
      const mid = Math.round(was.dur * 0.45);
      const { ids } = run({ op: "split", id, at: mid, as: "tmp_b" });
      const [a, b] = [video(tl, id), video(tl, ids.tmp_b!)];
      run({ op: "trim", id, edge: "start", to: 5 });
      for (const f of [0, 5, 20, mid - 1, mid, mid + 9, was.dur - 1]) {
        const c = f < mid ? a : b;
        expect(sourceAt(c, f), `${RAMPS[n]!.name} ${f}`).toBeCloseTo(sourceAt(was, f), 4);
        if (f >= 5 && f < mid) expect(sourceAt(video(tl, id), f)).toBeCloseTo(sourceAt(was, f), 4);
      }
    }
  });

  it("stays inside the source when it is made longer", () => {
    const { tl, run, id, after } = ramped();
    run({ op: "delete", id: after }, { op: "trim", id, edge: "end", to: 5000 });
    const c = video(tl, id);
    expect(sourceAt(c, endOf(c))).toBeLessThanOrEqual(300.01);
    expect(sourceAt(c, endOf(c))).toBeGreaterThan(290);
  });

  it("is silent, and heard again at one speed", () => {
    const { tl, run, id, after } = ramped();
    run({ op: "delete", id: after });
    expect(segments(tl.store.cut())).toEqual([]);
    expect(run({ op: "detach_sound", id }).errors[0]?.message).toMatch(/silent/);
    run({ op: "ramp", id, points: null }, { op: "speed", id, speed: 1 });
    expect(segments(tl.store.cut())).toHaveLength(1);
    expect(video(tl, id).ramp ?? null).toBeNull();
  });

  it("still shows all of it after many changes", () => {
    const { tl, run, id } = ramped();
    for (let i = 0; i < 40; i++)
      run({ op: "ramp", id, points: RAMPS[i % RAMPS.length]!.points, ripple: true });
    run({ op: "ramp", id, points: null }, { op: "speed", id, speed: 1, ripple: true });
    expect(video(tl, id)).toMatchObject({ in: 0, dur: 200 });
  });

  it("goes back in one step", () => {
    const { tl, id } = ramped();
    tl.history.undo();
    expect(video(tl, id)).toMatchObject({ dur: 200, speed: 1 });
    expect(video(tl, id).ramp ?? null).toBeNull();
  });
});
