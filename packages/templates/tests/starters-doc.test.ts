import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Words } from "@arture/search/meaning";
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

const MEANING = join(import.meta.dirname, "../../../apps/web/public/meaning");
const words = new Words(
  readFileSync(join(MEANING, "words.txt"), "utf8").split(" "),
  new Int8Array(readFileSync(join(MEANING, "words.bin"))),
);
it.each([
  ["say sorry to a customer", "sorry"],
  ["talk to a journalist", "press"],
  ["cook pasta", "recipe"],
  ["end of year numbers for the bosses", "report"],
  ["thank a teacher", "letter"],
  ["plan a journey", "trip"],
])("finds by meaning alone: %s", (query, id) => {
  const { found } = findStarters(query, { kind: "doc" }, words);
  expect(found.slice(0, 4).map((s) => s.id)).toContain(id);
});
it("offers nothing for what means nothing", () => {
  expect(findStarters("qwertz asdf", {}, words).found).toEqual([]);
});

it("stays on one shelf when asked to", () => {
  const { found } = findStarters("plan", { group: "Life and events" });
  expect(found.length).toBeGreaterThan(1);
  expect(new Set(found.map((s) => s.group))).toEqual(new Set(["Life and events"]));
});
