import { applyOps, Engine, lint } from "@arture/engine";
import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  type Category,
  getTemplate,
  inCategory,
  LOOKS,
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

  it.each(TEMPLATES.map((t) => [t.slug, t] as const))("%s passes the design lint", (_, t) => {
    const engine = new Engine();
    const page = engine.addPage(t.w, t.h, t.background);
    applyOps(engine, templateBatch(t, page));
    const errors = lint(engine.store, page).filter((i) => i.severity === "error");
    expect(errors.map((i) => i.message)).toEqual([]);
  });

  it("looks up by slug", () => {
    expect(getTemplate("open-studio")?.format).toBe("portrait");
    expect(getTemplate("nope")).toBeUndefined();
  });
});

describe("catalogue", () => {
  it("lists every template exactly once", () => {
    expect(TEMPLATES.every(Boolean)).toBe(true);
    expect(TEMPLATES).toHaveLength(43);
  });

  it("spreads across looks", () => {
    for (const look of LOOKS) {
      const n = TEMPLATES.filter((t) => t.look === look).length;
      expect(n, look).toBeGreaterThanOrEqual(2);
      expect(n / TEMPLATES.length, look).toBeLessThanOrEqual(0.25);
    }
    for (let i = 1; i < TEMPLATES.length; i++)
      expect(TEMPLATES[i]!.look, TEMPLATES[i]!.slug).not.toBe(TEMPLATES[i - 1]!.look);
  });

  it("fills every rail filter", () => {
    for (const c of Object.keys(CATEGORIES) as Category[])
      expect(TEMPLATES.filter((t) => inCategory(t, c)).length).toBeGreaterThanOrEqual(3);
  });
});
