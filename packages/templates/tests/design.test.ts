import { contrast } from "@arture/engine";
import { describe, expect, it } from "vitest";
import { PALETTES } from "../src/design/palettes";

describe("palettes", () => {
  it.each(PALETTES.map((p) => [p.id, p] as const))("%s keeps its text readable", (_, p) => {
    expect(contrast(p.ink, p.bg), "ink on bg").toBeGreaterThanOrEqual(7);
    expect(contrast(p.ink, p.surface), "ink on surface").toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.muted, p.bg), "muted on bg").toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.muted, p.surface), "muted on surface").toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.accent, p.bg), "accent on bg").toBeGreaterThanOrEqual(3);
  });

  it("have unique ids and cover light, dark, pastel and festive", () => {
    expect(new Set(PALETTES.map((p) => p.id)).size).toBe(PALETTES.length);
    const tags = new Set(PALETTES.flatMap((p) => p.tags));
    for (const t of ["dark", "pastel", "festive", "retro", "minimal", "wedding", "civic"])
      expect(tags, t).toContain(t);
  });
});
