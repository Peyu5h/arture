import { expect, test } from "vitest";
import { ground } from "@/editor/ask/behind";

const some = (n: number, tone: number, spread = 0) =>
  Array.from({ length: n }, (_, i) => tone + ((i * 7) % 10) * (spread / 10));

test("small words want one calm ground behind them", () => {
  expect(ground([...some(60, 20), ...some(40, 90)])).toBe("edge");
  expect(ground([...some(96, 20), ...some(4, 90)])).toBe("calm");
  expect(ground([...some(60, 20), ...some(40, 34)])).toBe("calm");
  // a photo with light and dark in it, and one that was darkened for the words
  expect(ground(some(100, 20, 180))).toBe("busy");
  expect(ground(some(100, 20, 30))).toBe("calm");
});
