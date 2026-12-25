import { expect, it } from "vitest";
import { edits, stem, words } from "../src/words";

it("reads words in any script", () => {
  expect(words("Women's Café — 50% OFF!")).toEqual(["womens", "cafe", "50", "off"]);
  expect(words("शुभ दीपावली")).toHaveLength(2);
});

it("brings the forms of a word together and keeps others apart", () => {
  for (const [a, b] of [
    ["parties", "party"],
    ["cookies", "cookie"],
    ["movies", "movie"],
    ["invitation", "invite"],
    ["celebrating", "celebration"],
    ["wedding", "weddings"],
    ["hiring", "hire"],
    ["planned", "planning"],
    ["glasses", "glass"],
    ["recipes", "recipe"],
    ["skating", "skate"],
  ] as const)
    expect(stem(a), a).toBe(stem(b));
  for (const [a, b] of [
    ["poster", "post"],
    ["plane", "plan"],
    ["care", "car"],
    ["string", "str"],
  ] as const)
    expect(stem(a), a).not.toBe(stem(b));
});

it("counts edits, a swap as one, and lets an open word go on", () => {
  expect(edits("brithday", "birthday", 2, false)).toBe(1);
  expect(edits("birtd", "birthday", 1, true)).toBe(1);
  expect(edits("cat", "elephant", 2, false)).toBe(3);
});
