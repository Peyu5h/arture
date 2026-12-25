import { expect, it } from "vitest";
import { moved, pulled, shaped } from "@/video/stage/crop-box";

const ALL = { x: 0, y: 0, w: 1, h: 1 };

it("a corner is pulled while the one across stays", () => {
  expect(pulled(ALL, -1, -1, 0.25, 0.5)).toEqual({ x: 0.25, y: 0.5, w: 0.75, h: 0.5 });
  const p = pulled({ x: 0.2, y: 0.2, w: 0.4, h: 0.4 }, 1, 0, 5, 5);
  expect(p).toEqual({ x: 0.2, y: 0.2, w: 0.8, h: 0.4 });
});

it("never leaves nothing", () => {
  expect(pulled(ALL, 1, 1, -4, -4)).toEqual({ x: 0, y: 0, w: 0.05, h: 0.05 });
});

it("keeps a shape and stays inside the picture", () => {
  const square = shaped(ALL, 0.5);
  expect(square).toEqual({ x: 0.25, y: 0, w: 0.5, h: 1 });
  for (const [u, v] of [
    [1, 1],
    [-1, 0],
    [0, 1],
    [1, -1],
  ] as const)
    for (const d of [-0.6, -0.1, 0.2, 0.9]) {
      const p = pulled(shaped({ x: 0.1, y: 0.3, w: 0.5, h: 0.2 }, 0.5), u, v, d, d, 0.5);
      expect(p.w / p.h).toBeCloseTo(0.5, 6);
      expect(Math.min(p.x, p.y)).toBeGreaterThanOrEqual(-1e-9);
      expect(Math.max(p.x + p.w, p.y + p.h)).toBeLessThanOrEqual(1 + 1e-9);
    }
});

it("moves no further than the edges", () => {
  expect(moved({ x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, 2, -2)).toEqual({
    x: 0.5,
    y: 0,
    w: 0.5,
    h: 0.5,
  });
});
