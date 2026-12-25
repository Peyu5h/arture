import { contrast } from "@arture/engine";
import { expect, it } from "vitest";
import { worst } from "../../../src/editor/ask/deck/stamp";

it("judges the ink of a page number by the part of a photo where it reads worst", () => {
  const half = [...Array(60).fill("#101010"), ...Array(60).fill("#f0f0f0")];
  // white looks fine against the middle grey of this photo, and is lost on half of it
  expect(contrast("#ffffff", "#808080")).toBeGreaterThan(3);
  expect(worst("#ffffff", half)).toBeLessThan(1.3);
  // a few stray pixels do not count
  expect(worst("#ffffff", [...Array(110).fill("#101010"), ...Array(10).fill("#f0f0f0")])).toBe(
    contrast("#ffffff", "#101010"),
  );
});
