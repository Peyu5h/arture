import { describe, expect, it } from "vitest";
import { SHAPE_CATS, SHAPES } from "../src";

describe("shapes", () => {
  it("have unique names, a category, tags and a use", () => {
    expect(new Set(SHAPES.map((s) => s.name)).size).toBe(SHAPES.length);
    for (const s of SHAPES) {
      expect(SHAPE_CATS).toContain(s.cat);
      expect(s.tags.length).toBeGreaterThan(2);
      expect(s.use.length).toBeGreaterThan(8);
    }
  });

  it("are well formed paths", () => {
    for (const s of SHAPES) {
      expect(s.d, s.name).toMatch(/^M/);
      expect(s.d, s.name).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("fill every category with at least four", () => {
    for (const c of SHAPE_CATS)
      expect(SHAPES.filter((s) => s.cat === c).length, c).toBeGreaterThanOrEqual(4);
  });
});
