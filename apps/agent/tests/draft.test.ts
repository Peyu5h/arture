import { type Direction, houseDirections } from "@arture/ai-client/approaches";
import { expect, test } from "vitest";
import { DirectionsRequest, DraftRequest, directorPrompt, draftPrompt } from "../src/draft";

const page = { w: 1080, h: 1350 };
const doc = { pageId: "p1", page, items: [] };
const messages = [{ id: "u", role: "user", parts: [{ type: "text", text: "Jazz night" }] }];
const directions = houseDirections();
const fig: Direction = {
  name: "Cut fig",
  idea: "A split fig on oxblood.",
  hero: "photo",
  layout: "Fig across the page, title at the foot.",
  colours: ["#641e2c", "#fff2dc", "#e38e79"],
  face: "Syne",
  photo: "split black fig",
};
const prompt = (direction: Direction) =>
  draftPrompt(DraftRequest.parse({ direction, doc, messages }));

test("each designer gets the page and its own direction after the same fixed prompt", () => {
  const prompts = directions.map(prompt);
  expect(new Set(prompts).size).toBe(3);
  for (const p of prompts) expect(p).toContain('"pageId":"p1"');
  const shared = prompts[0]!.indexOf("YOUR DIRECTION");
  expect(shared).toBeGreaterThan(5000);
  expect(new Set(prompts.map((p) => p.slice(0, shared))).size).toBe(1);
});

test("a direction hands over its photo and colours, and leaves the choice open without them", () => {
  const told = prompt(fig);
  for (const s of ["split black fig", "#641e2c", "Syne", "title at the foot"])
    expect(told).toContain(s);
  expect(prompt(directions[0]!)).not.toMatch(/undefined|its ground/);
});

test("a draft step without a page, a real direction or real messages is refused", () => {
  const ok = { direction: fig, doc, messages };
  const fine = (r: object) => DraftRequest.safeParse(r).success;
  expect(fine(ok)).toBe(true);
  expect(fine({ ...ok, direction: { ...fig, face: "Comic Sans" } })).toBe(false);
  expect(fine({ ...ok, direction: { ...fig, colours: ["red"] } })).toBe(false);
  expect(fine({ ...ok, doc: {} })).toBe(false);
  expect(fine({ ...ok, messages: [{ role: "user" }] })).toBe(false);
  expect(fine({ ...ok, messages: Array(5).fill(messages[0]) })).toBe(false);
});

test("the director is told what was seen, and shapes only an empty square", () => {
  const ask = { brief: "Jazz night", page: { w: 1080, h: 1080 }, seen: [] };
  const square = directorPrompt(DirectionsRequest.parse(ask));
  expect(square).toContain("poster 1080 by 1350");
  expect(square).not.toContain("wants others");
  const more = directorPrompt({ ...ask, page: { w: 1080, h: 1920 }, seen: ["Cut fig: a fig"] });
  expect(more).toContain("- Cut fig: a fig");
  expect(more).not.toContain("poster 1080 by 1350");
});
