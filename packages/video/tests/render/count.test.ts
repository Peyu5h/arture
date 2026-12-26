import { expect, it } from "vitest";
import { partOf } from "../../src/render/count";

it("counts in the way the number is written", () => {
  expect(partOf("12,480", 0.5)).toBe("6,240");
  expect(partOf("12,480", 0.01)).toBe("125");
  expect(partOf("98.6", 0.5)).toBe("49.3");
  expect(partOf("98.6", 0)).toBe("0.0");
  expect(partOf("1.250,50", 0.5)).toBe("625,25");
  expect(partOf("7", 1)).toBe("7");
});
