import { expect, it } from "vitest";
import { findStarters } from "../src/starters";

const first = (q: string) =>
  findStarters(q, { kind: "doc" })
    .found.slice(0, 3)
    .map((s) => s.id);

it.each([
  ["tell my boss how the week went", "update"],
  ["we need to hire someone", "job"],
  ["a new person starts on monday", "onboarding"],
  ["write down what was said", "meeting"],
  ["quit my job", "letter"],
  ["what went wrong last month", "retro"],
  ["change apartment", "moving"],
  ["pick between two options", "decision"],
  ["student exam revision", "lecture"],
  ["how much will it cost the client", "proposal"],
  ["reciepe", "recipe"],
])("finds a page for: %s", (query, id) => {
  expect(first(query)).toContain(id);
});

it("follows the ideas a model has of a query no word of ours is in", () => {
  expect(findStarters("bon appétit").found).toEqual([]);
  const { found, sure } = findStarters("bon appétit", {}, ["cooking", "chef", "restaurant"]);
  expect(found[0]?.id).toBe("recipe");
  expect(sure).toBe(0);
});

it("stays on one shelf when asked to", () => {
  const { found } = findStarters("plan", { group: "Life and events" });
  expect(found.length).toBeGreaterThan(1);
  expect(new Set(found.map((s) => s.group))).toEqual(new Set(["Life and events"]));
});
