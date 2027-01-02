import { applyAll, applyOps, Engine, lint } from "@arture/engine";
import { describe, expect, it } from "vitest";
import { drawing, PALETTES, restyle, TEMPLATES } from "../src";
import { AROUND } from "./fixtures/around";

const picks = ["mono", "night-navy", "holi-gulal", "forest-gold", "electric", "butter-cocoa"];

describe("restyle", () => {
  it.each(TEMPLATES.map((t) => [t.slug, t] as const))(
    "%s stays readable in every palette",
    async (_, t) => {
      const failures: string[] = [];
      for (const id of picks) {
        const engine = new Engine();
        const page = engine.addPage(t.w, t.h, t.background);
        (await drawing(t))(engine, page);
        const p = PALETTES.find((x) => x.id === id)!;
        const r = applyAll(engine, { label: "Restyle", ops: restyle(engine.store, page, p) });
        expect(r.errors).toEqual([]);
        expect(engine.store.get(page)).toMatchObject({ background: p.bg });
        for (const i of lint(engine.store, page))
          if (i.kind === "low_contrast" && !AROUND.has(t.slug))
            failures.push(`${id}: ${i.message}`);
      }
      expect(failures).toEqual([]);
    },
  );

  it("keeps a scrim see-through and leaves text over a photo alone", () => {
    const engine = new Engine();
    const page = engine.addPage(1000, 1000, "#ffffff");
    const box = { x: 0, y: 0, w: 1000, h: 1000 };
    const { ids } = applyOps(engine, {
      label: "t",
      ops: [
        { op: "create", id: "tmp_p", type: "image", parentId: page, props: { ...box, asset: "a" } },
        {
          op: "create",
          id: "tmp_s",
          type: "rect",
          parentId: page,
          props: { ...box, fill: "#00000080" },
        },
        {
          op: "create",
          id: "tmp_t",
          type: "text",
          parentId: page,
          text: "Late set",
          props: { x: 100, y: 450, w: 800, h: 100, size: 80, color: "#fafafa" },
        },
      ],
    });
    applyOps(engine, { label: "r", ops: restyle(engine.store, page, PALETTES[0]!) });
    const at = (id: string) => engine.store.get(ids[id]!);
    expect(at("tmp_s")).toMatchObject({ fills: [{ color: expect.stringMatching(/80$/) }] });
    expect(at("tmp_t")).toMatchObject({ runs: [{ color: "#fafafa" }] });
  });

  it("gives a page with a gradient the palette's colour, and its words read on it", () => {
    const engine = new Engine();
    const page = engine.addPage(1000, 1000, {
      t: "linear",
      angle: 180,
      stops: [
        { o: 0, c: "#0b1f3a" },
        { o: 1, c: "#2f5d8c" },
      ],
    });
    const props = { x: 100, y: 450, w: 800, h: 100, size: 80, color: "#ffffff" };
    const { ids } = applyOps(engine, {
      label: "t",
      ops: [{ op: "create", id: "tmp_t", type: "text", parentId: page, text: "Late set", props }],
    });
    for (const p of PALETTES) {
      const r = applyOps(engine, { label: "r", ops: restyle(engine.store, page, p) });
      expect(r.errors).toEqual([]);
      expect(engine.store.get(page)).toMatchObject({ background: p.bg });
      expect(engine.store.get(ids.tmp_t!)).toMatchObject({ runs: [{ color: p.ink }] });
      expect(lint(engine.store, page).map((i) => i.kind)).not.toContain("low_contrast");
      engine.history.undo();
    }
  });
});
