import type { Node } from "@arture/schema";
import type { DocStore } from "./doc-store";

type Patch = Record<string, unknown>;

// everything about a layer that is a length
export function lengths(n: Node, k: number): Patch {
  const out: Patch = { w: n.w * k, h: n.h * k };
  if (n.effects)
    out.effects = n.effects.map((e) =>
      Object.fromEntries(
        Object.entries(e).map(([key, v]) => [key, typeof v === "number" ? v * k : v]),
      ),
    );
  if ("strokes" in n && n.strokes)
    out.strokes = n.strokes.map((s) => ({ ...s, width: s.width * k }));
  if ("radius" in n)
    out.radius = typeof n.radius === "number" ? n.radius * k : n.radius.map((r) => r * k);
  if (n.type === "path" && !n.viewBox) out.viewBox = [n.w, n.h];
  if (n.type === "text")
    out.runs = n.runs.map((r) => ({
      ...r,
      size: r.size * k,
      ...(r.spacing && { spacing: r.spacing * k }),
    }));
  return out;
}

// layers made bigger or smaller as one piece, so their gaps, alignment and type keep their
// proportions. a shared left or right edge stays where it is, otherwise the middle does
export function scalePatches(store: DocStore, ids: readonly string[], k: number) {
  const nodes = ids.flatMap((id) => store.get(id) ?? []);
  const left = Math.min(...nodes.map((n) => n.x));
  const right = Math.max(...nodes.map((n) => n.x + n.w));
  const top = Math.min(...nodes.map((n) => n.y));
  const bottom = Math.max(...nodes.map((n) => n.y + n.h));
  const near = (a: number, b: number) => Math.abs(a - b) < 3;
  const hung = (side: "left" | "right") =>
    nodes.every((n) =>
      n.type === "text" && nodes.length === 1
        ? n.align === side
        : near(side === "left" ? n.x : n.x + n.w, side === "left" ? left : right),
    );
  const cx = hung("left") ? left : hung("right") ? right : (left + right) / 2;
  const cy = (top + bottom) / 2;
  const out = new Map<string, Patch>();
  for (const n of nodes) {
    out.set(n.id, { x: cx + (n.x - cx) * k, y: cy + (n.y - cy) * k, ...lengths(n, k) });
    for (const id of store.descendants(n.id)) {
      const c = store.get(id)!;
      out.set(id, { x: c.x * k, y: c.y * k, ...lengths(c, k) });
    }
  }
  return out;
}
