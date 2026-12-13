import { expect, test } from "vitest";
import { focusPoint } from "../../src";

const image = (w: number, h: number, paint: (x: number, y: number) => number) => {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = paint(x, y);
      d.set([v, v, v, 255], (y * w + x) * 4);
    }
  return d;
};

test("a flat photo stays centred", () => {
  expect(
    focusPoint(
      image(32, 32, () => 120),
      32,
      32,
    ),
  ).toEqual({ x: 0.5, y: 0.5 });
});

test("a detailed subject in the top right pulls the focus toward it", () => {
  const w = 64;
  const h = 48;
  const d = image(w, h, (x, y) => (x > 44 && y < 16 ? ((x + y) % 2) * 255 : 128));
  const f = focusPoint(d, w, h);
  expect(f.x).toBeGreaterThan(0.7);
  expect(f.y).toBeLessThan(0.34);
});
