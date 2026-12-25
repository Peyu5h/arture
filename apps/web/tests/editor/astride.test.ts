import { expect, test } from "vitest";
import { twoGrounds } from "@/editor/ask/astride";

const some = (n: number, tone: number, spread = 0) =>
  Array.from({ length: n }, (_, i) => tone + ((i * 7) % 10) * (spread / 10));

test("only two plain colours that meet count as an edge", () => {
  expect(twoGrounds([...some(60, 20), ...some(40, 90)])).toBe(true);
  expect(twoGrounds([...some(96, 20), ...some(4, 90)])).toBe(false);
  expect(twoGrounds([...some(60, 20), ...some(40, 34)])).toBe(false);
  // a photo, or one colour that turns into another
  expect(twoGrounds(some(100, 20, 180))).toBe(false);
});
