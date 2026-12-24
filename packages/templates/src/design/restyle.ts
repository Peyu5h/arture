import { backdrop, contrast, type DocStore, pageColour } from "@arture/engine";
import type { Op, Paint } from "@arture/schema";
import type { Palette } from "./palettes";

type Role = "bg" | "surface" | "ink" | "muted" | "accent" | "pop";

export const hex = (c: string) => c.slice(0, 7).toLowerCase();
const rgb = (c: string) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
export const chroma = (c: string) => {
  const v = rgb(c);
  return (Math.max(...v) - Math.min(...v)) / 255;
};
export function mix(a: string, b: string, t: number) {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v + (y[i]! - v) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}
const bump = (m: Map<string, number>, k: string, by: number) => m.set(k, (m.get(k) ?? 0) + by);

// near the page colour reads as a band or card; loud colours alternate accent and pop;
// neutral shapes keep their weight as ink or muted
function shapeRole(c: string, bg: string, nextLoud: () => number): Role {
  const k = contrast(c, bg);
  if (k < 1.6) return "surface";
  if (chroma(c) > 0.25) return nextLoud() % 2 ? "pop" : "accent";
  return k > 4.5 ? "ink" : "muted";
}

// the most used text colour is ink; light text on dark shapes takes the page colour
function textRole(c: string, bg: string, main: boolean): Role {
  const k = contrast(c, bg);
  if (c === bg || k < 1.6) return "bg";
  if (main) return "ink";
  if (chroma(c) > 0.25) return "accent";
  return k > 7 ? "ink" : "muted";
}

// recolours a page with a palette by the role each colour plays (page, band, loud shape,
// main text, secondary text), then keeps every text readable on its new backdrop
export function restyle(store: DocStore, pageId: string, p: Palette): Op[] {
  const page = store.get(pageId);
  if (page?.type !== "page") return [];
  const oldBg = hex(pageColour(page));
  const short = Math.min(page.w, page.h);
  const ids = store.descendants(pageId);
  const area = new Map<string, number>();
  const chars = new Map<string, number>();
  for (const id of ids) {
    const n = store.get(id)!;
    if (n.type === "text") for (const r of n.runs) bump(chars, hex(r.color), r.text.length);
    else if ("fills" in n && n.fills[0]?.t === "solid")
      bump(area, hex(n.fills[0].color), n.w * n.h);
  }

  const shape = new Map<string, Role>([[oldBg, "bg"]]);
  let loud = 0;
  for (const [c] of [...area].sort((x, y) => y[1] - x[1]))
    if (!shape.has(c))
      shape.set(
        c,
        shapeRole(c, oldBg, () => loud++),
      );
  const text = new Map<string, Role>();
  for (const [i, [c]] of [...chars].sort((x, y) => y[1] - x[1]).entries())
    text.set(c, textRole(c, oldBg, i === 0));
  // transparency is part of the design, so it survives the new colour
  const shapeColour = (c: string) =>
    p[shape.get(hex(c)) ?? (contrast(hex(c), oldBg) > 4.5 ? "ink" : "muted")] + c.slice(7);
  const recolour = (paints: readonly Paint[]): Paint[] =>
    paints.map((f) => {
      if (f.t === "solid") return { ...f, color: shapeColour(f.color) };
      if (f.t === "image") return f;
      return { ...f, stops: f.stops.map((s) => ({ ...s, c: shapeColour(s.c) })) };
    });

  const ops: Op[] = [{ op: "update", id: pageId, props: { background: p.bg } }];
  for (const id of ids) {
    const n = store.get(id)!;
    if (n.type === "text") {
      const under = backdrop(store, pageId, id);
      // text over a photo was coloured for the photo
      if (!under) continue;
      const behind = under === oldBg ? p.bg : shapeColour(under);
      const runs = n.runs.map((r) => {
        const need = r.size >= short * 0.035 ? 3 : 4.5;
        const want = p[text.get(hex(r.color)) ?? "ink"];
        // white or near black only when no palette colour is readable on a mid-tone backdrop
        const options = [
          want,
          p.ink,
          p.bg,
          p.accent,
          p.pop,
          p.muted,
          p.surface,
          "#ffffff",
          "#111111",
        ];
        // faded text blends into its backdrop, as the lint measures it
        const seen = (c: string) => contrast(mix(behind, c, n.opacity), behind);
        const color =
          options.find((c) => seen(c) >= need) ??
          options.reduce((a, b) => (seen(b) > seen(a) ? b : a));
        return { ...r, color: color + r.color.slice(7) };
      });
      ops.push({ op: "update", id, props: { runs } });
    } else if ("fills" in n) {
      const strokes = n.strokes.map((s) => ({ ...s, paint: recolour([s.paint])[0]! }));
      ops.push({ op: "update", id, props: { fills: recolour(n.fills), strokes } });
    }
  }
  return ops;
}
