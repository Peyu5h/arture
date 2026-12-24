import type { NodeOf } from "@arture/schema";
import { describe, expect, it } from "vitest";
import { applyOps, boxOf, Engine, hitTest, hugged, inkOf, layoutText, lint } from "../../src";

// every letter is half its size wide, plus its spacing, and capitals are 0.7 of it tall. "AV"
// stands a tenth closer
const ctx = {
  font: "",
  letterSpacing: "0px",
  measureText(s: string) {
    const size = Number.parseFloat(/([\d.]+)px/.exec(ctx.font)![1]!);
    const kern = s.split("AV").length - 1;
    return {
      width: s.length * (size * 0.5 + Number.parseFloat(ctx.letterSpacing)) - kern * size * 0.1,
      fontBoundingBoxAscent: size * 0.8,
      fontBoundingBoxDescent: size * 0.2,
      actualBoundingBoxAscent: size * 0.7,
      actualBoundingBoxDescent: 0,
    };
  },
} as unknown as CanvasRenderingContext2D;

const SIZE = 100;
const box = { x: 100, y: 100, w: 800, h: 800, size: SIZE, lineHeight: 1, align: "center" };
function draw(...items: Record<string, unknown>[]) {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000);
  const { ids, errors } = applyOps(engine, {
    label: "t",
    ops: items.map(({ type = "text", ...props }, i) => ({
      op: "create" as const,
      id: `tmp_${i}`,
      type: type as "text",
      parentId: page,
      props: type === "text" ? { ...box, ...props } : props,
    })),
  });
  expect(errors).toEqual([]);
  const at = (i: number) => engine.store.get(ids[`tmp_${i}`]!) as NodeOf<"text">;
  return { engine, page, at, ids };
}
const pieces = (n: NodeOf<"text">) => layoutText(ctx, n).lines[0]!.pieces;
// the middle of a letter, half way up the capitals
const heart = (p: ReturnType<typeof pieces>[number]) => {
  const b = boxOf(p, SIZE * 0.7, 0);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
};

describe("bent text", () => {
  it("stands every letter on one circle, evenly along it, turned with it", () => {
    const n = draw({ text: "SUMMER", curve: 180 }).at(0);
    // six letters of 50 over half a circle
    const r = 300 / Math.PI + (SIZE * 0.7) / 2;
    const all = pieces(n);
    const middle = layoutText(ctx, n).across! / 2;
    expect(all).toHaveLength(6);
    for (const [i, p] of all.entries()) {
      expect(p.turn).toBeCloseTo((((i + 0.5) / 6) * 180 - 90) * (Math.PI / 180));
      const { x, y } = heart(p);
      expect(x - 400).toBeCloseTo(r * Math.sin(p.turn!));
      expect(middle - y).toBeCloseTo(r * Math.cos(p.turn!));
    }
    // it arches: the ends hang below the middle
    expect(heart(all[0]!).y).toBeGreaterThan(heart(all[2]!).y);
    expect(heart(all[5]!).y).toBeCloseTo(heart(all[0]!).y);
  });

  it("below 0 runs under the circle, still read from left to right", () => {
    const all = pieces(draw({ text: "SUMMER", curve: -180 }).at(0));
    expect(heart(all[0]!).x).toBeLessThan(heart(all[5]!).x);
    expect(heart(all[0]!).y).toBeLessThan(heart(all[2]!).y);
    expect(all[0]!.turn).toBeCloseTo(-all[5]!.turn!);
    expect(all[0]!.turn).toBeGreaterThan(0);
  });

  it("goes all the way round with a gap between the last letter and the first", () => {
    const all = pieces(draw({ text: "ROUND AND ROUND AND ", curve: 360 }).at(0));
    const step = all[1]!.turn! - all[0]!.turn!;
    const gap = 2 * Math.PI - (all.at(-1)!.turn! - all[0]!.turn!);
    expect(gap).toBeGreaterThan(step);
  });

  it("keeps kerning, letter spacing and the size of each run", () => {
    const [a, v, o] = pieces(draw({ text: "AVO", curve: 1 }).at(0));
    // along the line a tenth of the size is missing between the first two only
    expect(v!.x - a!.x).toBeCloseTo(40, 0);
    expect(o!.x - v!.x).toBeCloseTo(50, 0);
    const [b, c] = pieces(draw({ text: "OOO", spacing: 20, curve: 1 }).at(0));
    expect(c!.x - b!.x).toBeCloseTo(70, 0);
  });

  it("words with a line break stay straight", () => {
    const { lines } = layoutText(ctx, draw({ text: "TWO\nLINES", curve: 90 }).at(0));
    expect(lines).toHaveLength(2);
    expect(lines[0]!.pieces[0]!.turn).toBeUndefined();
  });

  it("over and under one circle fill the same ring", () => {
    const { at } = draw({ text: "NORTH", curve: 120 }, { text: "SHORE", curve: -120 });
    const [a, b] = [layoutText(ctx, at(0)), layoutText(ctx, at(1))];
    expect(a.across).toBeCloseTo(b.across!);
    const far = (n: NodeOf<"text">, y: number) =>
      pieces(n).map((p) => Math.hypot(heart(p).x - 400, heart(p).y - y));
    const middle = a.across! / 2;
    const rings = [...far(at(0), middle), ...far(at(1), b.height - middle)];
    for (const r of rings) expect(r).toBeCloseTo(rings[0]!);
  });

  it("a box hugs the letters without moving them, turned layers and straight lines too", () => {
    for (const props of [
      { curve: 150 },
      { curve: -200, valign: "bottom", align: "right" },
      { curve: 90, valign: "middle", rotation: 30 },
      { curve: 0, align: "left" },
    ]) {
      const { engine, at } = draw({ text: "HARBOUR", ...props });
      const before = at(0);
      const hug = hugged(ctx, before);
      const where = (n: NodeOf<"text">) => {
        const l = layoutText(ctx, n);
        const down = n.valign === "top" ? 0 : (n.h - l.height) / (n.valign === "middle" ? 2 : 1);
        const a = (n.rotation * Math.PI) / 180;
        return l.lines[0]!.pieces.map((p) => {
          const dx = p.x - n.w / 2;
          const dy = down + l.lines[0]!.baseline + (p.y ?? 0) - n.h / 2;
          return [
            n.x + n.w / 2 + dx * Math.cos(a) - dy * Math.sin(a),
            n.y + n.h / 2 + dx * Math.sin(a) + dy * Math.cos(a),
          ] as const;
        });
      };
      const was = where(before);
      engine.transact(() => engine.patchNode(before.id, { ...hug }), "local");
      const now = at(0);
      for (const [i, [x, y]] of where(now).entries()) {
        // the box is rounded up to whole pixels
        expect(Math.abs(x - was[i]![0])).toBeLessThan(1.1);
        expect(Math.abs(y - was[i]![1])).toBeLessThan(1.1);
      }
      for (const b of inkOf(ctx, now)) {
        expect(b.x).toBeGreaterThan(-1);
        expect(b.x + b.w).toBeLessThan(now.w + 1);
      }
      expect(now.w).toBeLessThan(before.w);
      // hugging again changes nothing
      const again = hugged(ctx, now);
      expect(Math.abs(again.x - now.x) + Math.abs(again.y - now.y)).toBeLessThan(0.05);
      expect([again.w, again.h]).toEqual([now.w, now.h]);
      const page = engine.store.pages()[0]!.id;
      expect(hitTest(engine.store, page, now.x + now.w / 2, now.y + now.h / 2)).toBe(now.id);
    }
  });
});

describe("checks on bent text", () => {
  const kinds = (d: ReturnType<typeof draw>) =>
    lint(d.engine.store, d.page, ctx).map((i) => i.kind);
  const arc = { text: "NORTH SHORE ROWING", curve: 200, size: 60 };

  it("lets things stand inside the arc and minds what lies on its letters", () => {
    const inside = draw(arc, { text: "1987", size: 60, x: 300, y: 330, w: 400, h: 60 });
    expect(kinds(inside)).not.toContain("text_overlap");
    const l = layoutText(ctx, draw(arc).at(0));
    const p = l.lines[0]!.pieces.at(-1)!;
    const b = boxOf(p, 42, 0);
    const spot = { x: 100 + b.x - 20, y: 100 + b.y - 10, w: 90, h: 60 };
    const on = draw(arc, { text: "19", size: 60, ...spot });
    expect(kinds(on)).toContain("text_overlap");
    const dot = { type: "ellipse", fill: "#d02020", w: 120, h: 120 };
    expect(kinds(draw(arc, { ...dot, x: 440, y: 330 }))).not.toContain("covered");
    expect(kinds(draw(arc, { ...dot, x: spot.x - 60, y: spot.y - 60, w: 200, h: 200 }))).toContain(
      "covered",
    );
  });

  it("reads the colour behind each letter, not behind the empty middle", () => {
    const disc = { type: "ellipse", fill: "#111111", x: 300, y: 250, w: 400, h: 400 };
    expect(kinds(draw(disc, { ...arc, color: "#111111" }))).not.toContain("low_contrast");
    expect(
      kinds(draw({ ...disc, x: 100, y: 0, w: 900, h: 900 }, { ...arc, color: "#222222" })),
    ).toContain("low_contrast");
  });
});
