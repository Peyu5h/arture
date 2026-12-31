import { expect, it } from "vitest";
import { readRange, sayRange } from "../../src/pdf/save/range";

it("reads pages the way people write them", () => {
  expect(readRange("1-3, 7", 9)).toEqual([0, 1, 2, 6]);
  expect(readRange(" 2 ; 2–1 ", 9)).toEqual([1, 1, 0]);
  expect(readRange("8-", 9)).toEqual([7, 8]);
  expect(readRange("-2", 9)).toEqual([0, 1]);
});

it("says so when it is not a list of pages there are", () => {
  for (const text of ["", ",", "a", "0", "4-12", "1-2-3", "1.5", "-"])
    expect(readRange(text, 9)).toBeNull();
});

it("writes the same in the shortest way", () => {
  expect(sayRange([0, 1, 2, 6])).toBe("1-3, 7");
  expect(sayRange([4])).toBe("5");
  expect(readRange(sayRange([2, 3, 0]), 4)).toEqual([2, 3, 0]);
});
