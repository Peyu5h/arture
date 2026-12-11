import { applyOps, Engine, lint } from "@arture/engine";
import { describe, expect, it } from "vitest";
import { PALETTES, restyle, TEMPLATES, templateBatch } from "../src";

const picks = ["mono", "night-navy", "holi-gulal", "forest-gold", "electric", "butter-cocoa"];

describe("restyle", () => {
  it.each(TEMPLATES.map((t) => [t.slug, t] as const))(
    "%s stays readable in every palette",
    (_, t) => {
      const failures: string[] = [];
      for (const id of picks) {
        const engine = new Engine();
        const page = engine.addPage(t.w, t.h, t.background);
        applyOps(engine, templateBatch(t, page));
        const p = PALETTES.find((x) => x.id === id)!;
        const r = applyOps(engine, { label: "Restyle", ops: restyle(engine.store, page, p) });
        expect(r.errors).toEqual([]);
        expect(engine.store.get(page)).toMatchObject({ background: p.bg });
        for (const i of lint(engine.store, page))
          if (i.kind === "low_contrast") failures.push(`${id}: ${i.message}`);
      }
      expect(failures).toEqual([]);
    },
  );
});
