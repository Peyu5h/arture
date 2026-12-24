import { expect, it } from "vitest";
import { concept, isPlain } from "../src/concept";

it("reads the idea behind an icon name", () => {
  for (const [name, idea] of [
    ["calendar-check-2", "calendar"],
    ["circle-user-filled", "user"],
    ["heart", "heart"],
    ["square", "square"],
    ["person-running-medium-dark", "person running"],
    ["ice-cream", "ice cream"],
  ] as const)
    expect(concept(name), name).toBe(idea);
});

it("tells a bare drawing from its states", () => {
  expect(isPlain("calendar")).toBe(true);
  expect(isPlain("calendar-off")).toBe(false);
  expect(isPlain("waving-hand-dark")).toBe(false);
});
