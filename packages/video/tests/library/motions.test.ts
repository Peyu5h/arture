import { describe, expect, it } from "vitest";
import { LoopType, loopAt, MotionType, sideOf } from "../../src";
import { KINDS, LEAVING, LOOPS, MOTIONS } from "../../src/library";
import { arrive } from "../../src/render/arrive";
import type { Ctx } from "../../src/render/compose";

it("offers every motion and loop there is", () => {
  expect(new Set(MOTIONS.map((m) => m.type))).toEqual(new Set(MotionType.options));
  expect(LOOPS.map((l) => l.type).sort()).toEqual([...LoopType.options].sort());
  expect(new Set(MOTIONS.map((m) => m.id)).size).toBe(MOTIONS.length);
  expect(Object.keys(LEAVING).filter((id) => !MOTIONS.some((m) => m.id === id))).toEqual([]);
  for (const t of MotionType.options) expect(KINDS[t].sides?.[0] ?? sideOf(t), t).toBe(sideOf(t));
  for (const m of MOTIONS) if (m.from) expect(KINDS[m.type].sides, m.name).toContain(m.from);
});

// follows where a point goes, how much of it is seen and whether it may be seen at all
function follow(type: MotionType, p: number) {
  let m = new Matrix(1, 0, 0, 1, 0, 0);
  const seen = { alpha: 1, drawn: false };
  const stack: [Matrix, number][] = [];
  const ctx = {
    globalAlpha: 1,
    save: () => stack.push([m, ctx.globalAlpha]),
    restore: () => ([m, ctx.globalAlpha] = stack.pop()!),
    translate: (x: number, y: number) => (m = m.by(1, 0, 0, 1, x, y)),
    scale: (x: number, y: number) => (m = m.by(x, 0, 0, y, 0, 0)),
    rotate: (a: number) => (m = m.by(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0)),
    transform: (...t: [number, number, number, number, number, number]) => (m = m.by(...t)),
    getTransform: () => m,
    beginPath() {},
    rect() {},
    arc() {},
    clip() {},
  };
  let now = m;
  arrive(ctx as unknown as Ctx, { type, p, leaving: false }, { w: 200, h: 100 }, 50, () => {
    now = m;
    Object.assign(seen, { alpha: ctx.globalAlpha, drawn: true });
  });
  return { ...seen, m: now };
}
class Matrix {
  constructor(
    readonly a: number,
    readonly b: number,
    readonly c: number,
    readonly d: number,
    readonly e: number,
    readonly f: number,
  ) {}
  by(a: number, b: number, c: number, d: number, e: number, f: number) {
    return new Matrix(
      this.a * a + this.c * b,
      this.b * a + this.d * b,
      this.a * c + this.c * d,
      this.b * c + this.d * d,
      this.a * e + this.c * f + this.e,
      this.b * e + this.d * f + this.f,
    );
  }
}

describe("a motion", () => {
  it.each(MotionType.options)("%s starts out of sight and ends where the clip stands", (type) => {
    expect(follow(type, 0).drawn).toBe(false);
    // the last hair of it, so nothing jumps when it is over
    const { alpha, m } = follow(type, 0.999);
    expect(alpha).toBeGreaterThan(0.99);
    for (const [v, to] of [
      [m.a, 1],
      [m.b, 0],
      [m.c, 0],
      [m.d, 1],
    ] as const)
      expect(v).toBeCloseTo(to, 1);
    expect(Math.hypot(m.e, m.f)).toBeLessThan(1);
  });
});

it("loops come back to where they began", () => {
  for (const type of LoopType.options) {
    const [a, b] = [0, 60].map((at) => loopAt({ type, dur: 60 }, at));
    expect(b!.scale, type).toBeCloseTo(a!.scale, 3);
    expect(b!.y, type).toBeCloseTo(a!.y, 3);
    expect(b!.turn % 360, type).toBeCloseTo(a!.turn, 3);
  }
});
