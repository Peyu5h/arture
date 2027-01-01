import { expect, it } from "vitest";
import { STARTERS } from "../src/starters";

it("names every file once, with all it is found by", () => {
  const keys = STARTERS.map((s) => `${s.kind}/${s.id}`);
  expect(new Set(keys).size).toBe(keys.length);
  for (const s of STARTERS) expect(s.about.split(" | "), s.id).toHaveLength(5);
});
