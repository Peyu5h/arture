import { describe, expect, it } from "vitest";
import { cornersOf, filled, holds, type Place, pulled } from "../src";

const box: Place = { x: 100, y: 50, w: 200, h: 100, rotation: 0 };
const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe("pulled", () => {
  it("keeps the corner across from the one that is pulled", () => {
    const p = pulled(box, [1, 1], { x: 400, y: 250 });
    expect(p).toMatchObject({ x: 100, y: 50, w: 300, h: 200 });
  });
  it("does so for a turned box too", () => {
    const t = { ...box, rotation: 30 };
    const [was] = cornersOf(t);
    const [now, , pulledTo] = cornersOf(pulled(t, [1, 1], { x: 420, y: 330 }));
    near(now.x, was.x);
    near(now.y, was.y);
    near(pulledTo.x, 420);
    near(pulledTo.y, 330);
  });
  it("keeps its shape, and its middle", () => {
    const p = pulled(box, [1, 1], { x: 400, y: 110 }, { even: true, middle: true });
    near(p.w / p.h, 2);
    near(p.x + p.w / 2, 200);
    near(p.w, 400);
  });
  it("never turns inside out", () => {
    expect(pulled(box, [-1, 0], { x: 900, y: 0 }).w).toBe(1);
  });
});

it("knows what lies on a turned box", () => {
  const t = { ...box, rotation: 90 };
  expect(holds(t, { x: 200, y: 10 })).toBe(true);
  expect(holds(t, { x: 110, y: 100 })).toBe(false);
});

it("leaves no empty corner when a crop is turned", () => {
  const size = { w: 400, h: 300 };
  const all = { x: 0, y: 0, w: 400, h: 300 };
  expect(filled({ box: all, turn: 0 }, size).box).toEqual(all);
  const { box: b } = filled({ box: all, turn: 10 }, size);
  near(b.w / b.h, 4 / 3);
  expect(b.w).toBeLessThan(330);
  // the corners touch the edge of the turned picture
  const picture = { ...all, rotation: 10 };
  for (const c of cornersOf({
    ...b,
    x: b.x + 0.01,
    y: b.y + 0.01,
    w: b.w - 0.02,
    h: b.h - 0.02,
    rotation: 0,
  }))
    expect(holds(picture, c)).toBe(true);
});
