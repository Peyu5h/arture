import { drawText, type Engine, LINT } from "@arture/engine";
import type { NodeOf } from "@arture/schema";

const SIZE = 800;
// letters may kiss; more ink than this in one place is a collision
const SHARED = 0.015;

const words = (n: NodeOf<"text">) => n.runs.map((r) => r.text).join("");
const quote = (n: NodeOf<"text">) => `"${words(n).slice(0, 24)}"`;

// text layers whose letters land on each other, by the ink itself, so tilted and tightly set type
// is judged as it looks. type blended into other type is laid there on purpose
export function collisions(engine: Engine, pageId: string) {
  const page = engine.store.get(pageId);
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!page || !ctx) return [];
  const zoom = SIZE / Math.max(page.w, page.h);
  const [width, height] = [Math.ceil(page.w * zoom), Math.ceil(page.h * zoom)];
  Object.assign(ctx.canvas, { width, height });
  const inked = engine.store.descendants(pageId).flatMap((id) => {
    const n = engine.store.get(id)!;
    if (n.type !== "text" || !n.visible || n.blend || n.opacity < LINT.decorative) return [];
    const { x, y } = engine.store.absolute(id);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.scale(zoom, zoom);
    ctx.translate(x + n.w / 2, y + n.h / 2);
    ctx.rotate((n.rotation * Math.PI) / 180);
    ctx.translate(-n.w / 2, -n.h / 2);
    drawText(ctx, n);
    const { data } = ctx.getImageData(0, 0, width, height);
    const ink = new Set<number>();
    for (let i = 3; i < data.length; i += 4) if (data[i]! > 128) ink.add(i);
    return ink.size ? [{ n, ink }] : [];
  });
  return inked.flatMap((over, i) =>
    inked.slice(0, i).flatMap((under) => {
      const [few, many] =
        over.ink.size < under.ink.size ? [over.ink, under.ink] : [under.ink, over.ink];
      let shared = 0;
      for (const at of few) if (many.has(at)) shared++;
      if (shared <= few.size * SHARED) return [];
      return [
        {
          id: over.n.id,
          severity: "error" as const,
          message: `the letters of ${quote(over.n)} run into ${quote(under.n)}; move or resize one so both are clear`,
        },
      ];
    }),
  );
}
