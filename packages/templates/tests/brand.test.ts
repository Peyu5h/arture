import { applyOps, contrast, Engine, lint } from "@arture/engine";
import { describe, expect, it } from "vitest";
import { applyBrand, brandPalette, refont, restyle, TEMPLATES, templateBatch } from "../src";

const brands: [string, string[]][] = [
  ["one blue", ["#1d4ed8"]],
  ["yellow and black", ["#ffd400", "#111111"]],
  ["dark first", ["#0f172a", "#38bdf8", "#f472b6"]],
  ["pastels", ["#fde2e4", "#cde9e0", "#fff1c1"]],
  ["saffron green", ["#ff9933", "#138808", "#ffffff", "#000080"]],
  ["grey only", ["#777777"]],
];

describe("brand kit", () => {
  it.each(brands)("%s gives a readable palette", (_, cs) => {
    const p = brandPalette(cs);
    expect(contrast(p.ink, p.bg)).toBeGreaterThanOrEqual(7);
    expect(contrast(p.ink, p.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.muted, p.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.muted, p.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.accent, p.bg)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.pop, p.bg)).toBeGreaterThanOrEqual(3);
  });

  it("keeps a dark first colour as the page", () => {
    expect(brandPalette(["#0f172a", "#38bdf8"]).bg).toBe("#0f172a");
    expect(brandPalette(["#1d4ed8"]).accent).toBe("#1d4ed8");
  });

  it.each(brands)("%s restyles every template without contrast errors", (_, cs) => {
    const p = brandPalette(cs);
    const failures: string[] = [];
    for (const t of TEMPLATES) {
      const engine = new Engine();
      const page = engine.addPage(t.w, t.h, t.background);
      applyOps(engine, templateBatch(t, page));
      applyOps(engine, { label: "Brand", ops: restyle(engine.store, page, p) });
      for (const i of lint(engine.store, page))
        if (i.kind === "low_contrast") failures.push(`${t.slug}: ${i.message}`);
    }
    expect(failures).toEqual([]);
  });

  it("refonts latin text only, headings by size", () => {
    const t = TEMPLATES.find((x) => x.slug === "blood-donation-camp")!;
    const engine = new Engine();
    const page = engine.addPage(t.w, t.h, t.background);
    applyOps(engine, templateBatch(t, page));
    const h = { family: "Playfair Display", weight: 700 };
    const b = { family: "DM Sans", weight: 400 };
    applyOps(engine, { label: "Fonts", ops: refont(engine.store, page, h, b) });
    const runs = engine.store.descendants(page).flatMap((id) => {
      const n = engine.store.get(id);
      return n?.type === "text" ? n.runs : [];
    });
    for (const r of runs)
      if (/[ऀ-෿]/.test(r.text)) expect(r.font).not.toBe(h.family);
      else expect([h.family, b.family]).toContain(r.font);
  });
});

describe("applyBrand", () => {
  it("recolours and refonts in one batch", () => {
    const t = TEMPLATES.find((x) => x.slug === "architect-card")!;
    const engine = new Engine();
    const page = engine.addPage(t.w, t.h, t.background);
    applyOps(engine, templateBatch(t, page));
    const h = { family: "Playfair Display", weight: 700 };
    const b = { family: "DM Sans", weight: 400 };
    const r = applyOps(engine, {
      label: "Brand",
      ops: applyBrand(engine.store, page, ["#0f172a", "#38bdf8"], h, b),
    });
    expect(r.errors).toEqual([]);
    expect(engine.store.get(page)).toMatchObject({ background: "#0f172a" });
    const name = engine.store
      .descendants(page)
      .map((id) => engine.store.get(id))
      .find((n) => n?.type === "text" && n.runs[0]!.text === "Kabir Shah");
    expect(name).toMatchObject({ runs: [{ font: h.family }] });
    expect(lint(engine.store, page).filter((i) => i.kind === "low_contrast")).toEqual([]);
  });
});
