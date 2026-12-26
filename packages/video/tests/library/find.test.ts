import { expect, it } from "vitest";
import { find, TITLES } from "../../src/library";

const ids = (q: string) => find(TITLES, q).map((t) => t.id);

it("finds by name, then by group, then by what it is for", () => {
  expect(ids("countdown")).toContain("rank");
  expect(ids("chapter")[0]).toBe("chapter");
  expect(ids("quotes").slice(0, 3).sort()).toEqual(["quote-card", "quote-line", "quote-serif"]);
  expect(ids("wedding")).toEqual(["quiet"]);
  expect(ids("wedding pirate")).toEqual([]);
  expect(ids(" ")).toHaveLength(TITLES.length);
});
