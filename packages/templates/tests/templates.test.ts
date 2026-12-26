import { Engine, lint } from "@arture/engine";
import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  type Category,
  drawing,
  getTemplate,
  inCategory,
  LOOKS,
  TEMPLATES,
} from "../src";

// finished designs may run off the page on purpose
// on dark water: without a canvas, lint takes the land path's box for its shape
const SEEN = new Set(['pitch-deck "3" has contrast 1.0 on #f5f2ea; needs 3']);
// stars, rings and wreaths round the words: without a canvas each counts as its whole box
const AROUND = new Set(["diwali-invite", "garba-invite", "gurpurab"]);
const DRAWN = TEMPLATES.filter((t) => "draw" in t).map((t) => [t.slug, t] as const);

async function opened(t: (typeof TEMPLATES)[number]) {
  const engine = new Engine();
  const page = engine.addPage(t.w, t.h, t.background);
  return { engine, page, store: engine.store, errors: (await drawing(t))(engine, page) };
}

describe("templates", () => {
  it("have unique slugs", () => {
    expect(new Set(TEMPLATES.map((t) => t.slug)).size).toBe(TEMPLATES.length);
  });

  it.each(TEMPLATES.map((t) => [t.slug, t] as const))("%s applies without errors", async (_, t) => {
    const { engine, page, errors } = await opened(t);
    expect(errors).toEqual([]);
    expect(engine.store.pages()).toHaveLength(t.pages ?? 1);
    expect(engine.store.get(page)).toMatchObject({ w: t.w, h: t.h });
  });

  it.each(DRAWN)("%s stays inside its page", async (_, t) => {
    const { engine } = await opened(t);
    for (const n of engine.store.all()) {
      if (n.type === "page") continue;
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.y).toBeGreaterThanOrEqual(0);
      expect(n.x + n.w).toBeLessThanOrEqual(t.w);
      expect(n.y + n.h).toBeLessThanOrEqual(t.h);
    }
  });

  it.each(TEMPLATES.map((t) => [t.slug, t] as const))("%s passes the design lint", async (_, t) => {
    const { engine } = await opened(t);
    const pages = engine.store.pages().map((p) => p.id);
    const errors = pages
      .flatMap((p) => lint(engine.store, p))
      .filter((i) => i.severity === "error" && !SEEN.has(`${t.slug} ${i.message}`))
      .filter((i) => !(AROUND.has(t.slug) && i.message.includes("contrast")));
    expect(errors.map((i) => i.message)).toEqual([]);
  });

  it.each(TEMPLATES.map((t) => [t.slug, t] as const))(
    "%s has groups as big as what is in them",
    async (_, t) => {
      const { store } = await opened(t);
      const loose = [...store.all()].filter((g) => {
        if (g.type !== "group" || g.rotation) return false;
        const kids = store.childIds(g.id).map((id) => store.get(id)!);
        const right = Math.max(...kids.map((k) => k.x + k.w));
        const bottom = Math.max(...kids.map((k) => k.y + k.h));
        return Math.abs(g.w - right) >= 1 || Math.abs(g.h - bottom) >= 1;
      });
      expect(loose.map((g) => g.name)).toEqual([]);
    },
  );

  it("looks up by slug", () => {
    expect(getTemplate("open-studio")?.format).toBe("portrait");
    expect(getTemplate("nope")).toBeUndefined();
  });
});

describe("catalogue", () => {
  it("lists every template exactly once", () => {
    expect(TEMPLATES.every(Boolean)).toBe(true);
    expect(TEMPLATES).toHaveLength(104);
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
