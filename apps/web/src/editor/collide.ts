import { drawText, type Engine, LINT } from "@arture/engine";
import type { NodeOf } from "@arture/schema";

const SIZE = 800;
// letters may kiss; more ink than this in one place is a collision
const SHARED = 0.015;
// of the height of the letters: phrases nearer than this on one line read as a single one
const APART = 1;

const words = (n: NodeOf<"text">) => n.runs.map((r) => r.text).join("");
const quote = (n: NodeOf<"text">) => `"${words(n).slice(0, 24)}"`;

type Inked = { n: NodeOf<"text">; ink: Set<number>; x: number[]; y: number[] };

// two facts side by side, such as "8 to 1" and "Mill Square". a sign beside its number or a
// headline in two colours is one thing on purpose
function oneLine(a: Inked, b: Inked) {
  const phrases = [a, b].every(({ n }) => n.rotation === 0 && /\S\s+\S/.test(words(n)));
  const paint = ({ n }: Inked) => n.runs[0]?.color;
  if (!phrases || paint(a) !== paint(b)) return false;
  const gap = Math.max(a.x[0]!, b.x[0]!) - Math.min(a.x[1]!, b.x[1]!);
  const level = Math.min(a.y[1]!, b.y[1]!) - Math.max(a.y[0]!, b.y[0]!);
  const tall = Math.min(a.y[1]! - a.y[0]!, b.y[1]! - b.y[0]!);
  return level > tall / 2 && gap >= 0 && gap < tall * APART;
}

// text layers whose letters land on each other, by the ink itself, so tilted and tightly set type
// is judged as it looks. type blended into other type is laid there on purpose
export function collisions(engine: Engine, pageId: string) {
  const page = engine.store.get(pageId);
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!page || !ctx) return [];
  const zoom = SIZE / Math.max(page.w, page.h);
  const [width, height] = [Math.ceil(page.w * zoom), Math.ceil(page.h * zoom)];
  Object.assign(ctx.canvas, { width, height });
  const inked = engine.store.descendants(pageId).flatMap((id): Inked[] => {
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
    const [xs, ys] = [
      [width, 0],
      [height, 0],
    ];
    for (let i = 3; i < data.length; i += 4) {
      if (data[i]! <= 128) continue;
      ink.add(i);
      const [px, py] = [(i >> 2) % width, Math.floor((i >> 2) / width)];
      xs[0] = Math.min(xs[0]!, px);
      xs[1] = Math.max(xs[1]!, px);
      ys[0] = Math.min(ys[0]!, py);
      ys[1] = Math.max(ys[1]!, py);
    }
    return ink.size ? [{ n, ink, x: xs, y: ys }] : [];
  });
  return inked.flatMap((over, i) =>
    inked.slice(0, i).flatMap((under) => {
      const [few, many] =
        over.ink.size < under.ink.size ? [over.ink, under.ink] : [under.ink, over.ink];
      let shared = 0;
      for (const at of few) if (many.has(at)) shared++;
      if (shared <= few.size * SHARED)
        return oneLine(over, under)
          ? [
              {
                id: over.n.id,
                severity: "error" as const,
                message: `${quote(under.n)} and ${quote(over.n)} read as one phrase; put them on lines of their own or well apart`,
              },
            ]
          : [];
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
