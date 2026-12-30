import { expect, test } from "vitest";
import { logoColours } from "@/lib/logo-colours";

const pixels = (...runs: [n: number, r: number, g: number, b: number, a?: number][]) => ({
  data: new Uint8ClampedArray(
    runs.flatMap(([n, r, g, b, a = 255]) => Array.from({ length: n }, () => [r, g, b, a]).flat()),
  ),
});

test("a logo gives its flat colours, the strongest first, without paper and blended edges", () => {
  const logo = pixels(
    [600, 255, 255, 255],
    [300, 20, 20, 24],
    [200, 230, 60, 30],
    [4, 140, 40, 28],
    [100, 0, 0, 0, 0],
  );
  expect(logoColours(logo)).toEqual(["#e63c1e", "#141418"]);
});

test("one that is black on white is black, and an empty one has none", () => {
  expect(logoColours(pixels([90, 255, 255, 255], [10, 0, 0, 0]))).toEqual(["#000000"]);
  expect(logoColours(pixels([50, 0, 0, 0, 0]))).toEqual([]);
});
