import { expect, test } from "vitest";
import { snapBox, union } from "@/editor/snap";

const page = { x: 0, y: 0, w: 1000, h: 1000 };

test("a box near the page centre snaps to it", () => {
  const s = snapBox({ x: 447, y: 120, w: 100, h: 100 }, [page], 6);
  expect(s.dx).toBe(3);
  expect(s.vx).toBe(500);
  expect(s.hy).toBeUndefined();
});

test("edges snap to another layer, and nothing snaps out of tolerance", () => {
  const other = { x: 200, y: 600, w: 80, h: 80 };
  expect(snapBox({ x: 284, y: 300, w: 50, h: 50 }, [other], 6).dx).toBe(-4);
  expect(snapBox({ x: 320, y: 300, w: 50, h: 50 }, [other], 6)).toMatchObject({ dx: 0, dy: 0 });
});

test("union covers every box", () => {
  expect(
    union([
      { x: 10, y: 10, w: 10, h: 10 },
      { x: 50, y: 0, w: 5, h: 40 },
    ]),
  ).toEqual({ x: 10, y: 0, w: 45, h: 40 });
});
