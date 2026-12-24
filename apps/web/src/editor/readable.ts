import { contrast, type Engine, LINT, layoutText } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { drawThumbnail } from "./thumbnail";

// small enough to be quick and to blur photo grain the eye ignores too
const SIZE = 540;
const COLUMNS = 24;
const TOO_MUCH = 0.3;

const hex = (n: number) => n.toString(16).padStart(2, "0");

// text that is hard to read on the picture really behind it: photos, blends and see-through
// layers can only be judged by their pixels
export function hardToRead(engine: Engine, pageId: string, ctx: CanvasRenderingContext2D) {
  const page = engine.store.get(pageId);
  const texts = engine.store
    .descendants(pageId)
    .map((id) => engine.store.get(id)!)
    .filter((n): n is NodeOf<"text"> => n.type === "text" && n.visible);
  if (!page || !texts.length) return [];
  const canvas = document.createElement("canvas");
  drawThumbnail(
    engine,
    pageId,
    canvas,
    SIZE,
    new Map(texts.map((n) => [n.id, { visible: false }])),
  );
  const { width, height } = canvas;
  const pixels = canvas.getContext("2d")!.getImageData(0, 0, width, height).data;
  const zoom = SIZE / Math.max(page.w, page.h);
  const at = (x: number, y: number) => {
    const [px, py] = [Math.floor(x * zoom), Math.floor(y * zoom)];
    if (px < 0 || py < 0 || px >= width || py >= height) return null;
    const i = (py * width + px) * 4;
    return `#${hex(pixels[i]!)}${hex(pixels[i + 1]!)}${hex(pixels[i + 2]!)}`;
  };
  return texts.flatMap((n) => {
    // outlines, shadows, faint decoration and see-through letters are drawn to be seen otherwise
    if (n.strokes?.length || n.effects?.some((e) => e.t === "shadow") || n.blend) return [];
    if (n.opacity < 0.7 || n.runs.some((r) => r.color.length > 7)) return [];
    const { x, y } = engine.store.absolute(n.id);
    const turn = (n.rotation * Math.PI) / 180;
    const layout = layoutText(ctx, n);
    const free = n.h - layout.height;
    const down = n.valign === "middle" ? free / 2 : n.valign === "bottom" ? free : 0;
    let [seen, lost] = [0, 0];
    for (const line of layout.lines)
      for (const { run, x: left, w } of line.pieces)
        for (let i = 0; i < COLUMNS; i++)
          for (const up of [0.15, 0.35, 0.55]) {
            const dx = left + (w * (i + 0.5)) / COLUMNS - n.w / 2;
            const dy = down + line.baseline - run.size * up - n.h / 2;
            const under = at(
              x + n.w / 2 + dx * Math.cos(turn) - dy * Math.sin(turn),
              y + n.h / 2 + dx * Math.sin(turn) + dy * Math.cos(turn),
            );
            if (!under) continue;
            const large = run.size >= Math.min(page.w, page.h) * LINT.largeText;
            seen++;
            const ratio = contrast(run.color, under);
            // letters that vanish are worse than letters that are faint
            if (ratio < (large ? 2.6 : 3.6)) lost += ratio < 1.5 ? 2 : 1;
          }
    if (!seen || lost / seen < TOO_MUCH) return [];
    const words = n.runs
      .map((r) => r.text)
      .join("")
      .slice(0, 24);
    return [
      {
        id: n.id,
        severity: "error" as const,
        message: `"${words}" is hard to read: ${Math.min(100, Math.round((lost / seen) * 100))}% of it is too close in tone to what is behind it. Change its colour, lay a gradient under it, or move it`,
      },
    ];
  });
}
