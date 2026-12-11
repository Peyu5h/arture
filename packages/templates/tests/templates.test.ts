import { applyOps, Engine } from "@arture/engine";
import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  type Category,
  getTemplate,
  inCategory,
  TEMPLATES,
  templateBatch,
} from "../src";

describe("templates", () => {
  it("have unique slugs", () => {
    expect(new Set(TEMPLATES.map((t) => t.slug)).size).toBe(TEMPLATES.length);
  });

  it.each(TEMPLATES.map((t) => [t.slug, t] as const))("%s applies without errors", (_, t) => {
    const engine = new Engine();
    const page = engine.addPage(t.w, t.h, t.background);
    const r = applyOps(engine, templateBatch(t, page));
    expect(r.errors).toEqual([]);
    expect(r.applied).toBe(templateBatch(t, page).ops.length);
  });

  it.each(TEMPLATES.map((t) => [t.slug, t] as const))("%s stays inside its page", (_, t) => {
    const engine = new Engine();
    const page = engine.addPage(t.w, t.h, t.background);
    applyOps(engine, templateBatch(t, page));
    for (const n of engine.store.all()) {
      if (n.type === "page") continue;
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.y).toBeGreaterThanOrEqual(0);
      expect(n.x + n.w).toBeLessThanOrEqual(t.w);
      expect(n.y + n.h).toBeLessThanOrEqual(t.h);
    }
  });

  it("looks up by slug", () => {
    expect(getTemplate("open-studio")?.format).toBe("portrait");
    expect(getTemplate("nope")).toBeUndefined();
  });
});

describe("catalogue", () => {
  it("lists every template exactly once", () => {
    expect(TEMPLATES.every(Boolean)).toBe(true);
    expect(TEMPLATES).toHaveLength(35);
  });

  it("fills every rail filter", () => {
    for (const c of Object.keys(CATEGORIES) as Category[])
      expect(TEMPLATES.filter((t) => inCategory(t, c)).length).toBeGreaterThanOrEqual(3);
  });
});
