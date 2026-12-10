import type { Node, NodeOf, Paint } from "@arture/schema";
import type { DocStore } from "../doc-store";
import { applyEffects, clearEffects, fitRect, paintStyle, sourceSize } from "./paint";

export interface View {
  x: number;
  y: number;
  zoom: number;
  dpr: number;
}

export type Preview = ReadonlyMap<string, Partial<Node>>;
export type ImageSource = (assetId: string) => CanvasImageSource | undefined;

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function renderPage(
  ctx: Ctx,
  store: DocStore,
  pageId: string,
  view: View,
  preview: Preview = new Map(),
  image?: ImageSource,
) {
  const page = store.get(pageId);
  if (page?.type !== "page") return;
  const { canvas } = ctx;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(
    view.zoom * view.dpr,
    0,
    0,
    view.zoom * view.dpr,
    -view.x * view.zoom * view.dpr,
    -view.y * view.zoom * view.dpr,
  );
  ctx.fillStyle = page.background;
  ctx.fillRect(0, 0, page.w, page.h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, page.w, page.h);
  ctx.clip();
  drawChildren(ctx, store, pageId, preview, image);
  ctx.restore();
}

function drawChildren(
  ctx: Ctx,
  store: DocStore,
  parentId: string,
  preview: Preview,
  image?: ImageSource,
) {
  for (const id of store.childIds(parentId)) {
    const base = store.get(id)!;
    const p = preview.get(id);
    const n = (p ? { ...base, ...p } : base) as Node;
    if (!n.visible) continue;
    ctx.save();
    ctx.globalAlpha *= n.opacity;
    ctx.translate(n.x + n.w / 2, n.y + n.h / 2);
    if (n.rotation) ctx.rotate((n.rotation * Math.PI) / 180);
    ctx.translate(-n.w / 2, -n.h / 2);
    if (n.effects?.length) applyEffects(ctx, n.effects);
    drawNode(ctx, n, image);
    if (n.effects?.length) clearEffects(ctx);
    if (n.type === "frame" && n.clip) {
      ctx.beginPath();
      ctx.rect(0, 0, n.w, n.h);
      ctx.clip();
    }
    if (n.type === "frame" || n.type === "group") drawChildren(ctx, store, id, preview, image);
    ctx.restore();
  }
}

function drawNode(ctx: Ctx, n: Node, image?: ImageSource) {
  switch (n.type) {
    case "rect":
    case "frame":
      shapePath(ctx, n);
      fillAndStroke(ctx, n, n.w, n.h);
      return;
    case "ellipse":
      ctx.beginPath();
      ctx.ellipse(n.w / 2, n.h / 2, n.w / 2, n.h / 2, 0, 0, Math.PI * 2);
      fillAndStroke(ctx, n, n.w, n.h);
      return;
    case "line":
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(n.w, n.h);
      for (const s of n.strokes) stroke(ctx, s.paint, s.width, n.w, n.h);
      return;
    case "path": {
      const path = new Path2D(n.d);
      if (n.viewBox) ctx.scale(n.w / n.viewBox[0], n.h / n.viewBox[1]);
      const [w, h] = n.viewBox ?? [n.w, n.h];
      for (const f of n.fills) {
        const style = paintStyle(ctx, f, w, h);
        if (!style) continue;
        ctx.fillStyle = style;
        ctx.fill(path, n.fillRule);
      }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const s of n.strokes) {
        const style = paintStyle(ctx, s.paint, w, h);
        if (!style || s.width <= 0) continue;
        ctx.strokeStyle = style;
        ctx.lineWidth = s.width;
        ctx.stroke(path);
      }
      return;
    }
    case "image": {
      const src = image?.(n.asset);
      if (src) {
        const size = sourceSize(src);
        const r = fitRect(size.w, size.h, n.w, n.h, n.fit);
        if (n.radius) {
          castShadow(ctx, n.w, n.h, n.radius);
          ctx.beginPath();
          ctx.roundRect(0, 0, n.w, n.h, n.radius);
          ctx.clip();
        }
        ctx.drawImage(src, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh);
      } else {
        ctx.fillStyle = "#e5e5e5";
        ctx.fillRect(0, 0, n.w, n.h);
      }
      return;
    }
    case "text":
      drawText(ctx, n);
      return;
  }
}

// a clip would cut the shadow off, so the shadow is cast alone first by a copy drawn far off the page
function castShadow(ctx: Ctx, w: number, h: number, radius: Parameters<Ctx["roundRect"]>[4]) {
  if (ctx.shadowColor === "transparent" || ctx.shadowColor === "rgba(0, 0, 0, 0)") return;
  const far = 1e5;
  const m = ctx.getTransform();
  const [ox, oy] = [ctx.shadowOffsetX, ctx.shadowOffsetY];
  ctx.shadowOffsetX = ox + m.a * far;
  ctx.shadowOffsetY = oy + m.b * far;
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.roundRect(-far, 0, w, h, radius);
  ctx.fill();
  ctx.shadowOffsetX = ox;
  ctx.shadowOffsetY = oy;
  ctx.shadowColor = "transparent";
}

function shapePath(ctx: Ctx, n: NodeOf<"rect"> | NodeOf<"frame">) {
  ctx.beginPath();
  const r = n.radius;
  if (r === 0) ctx.rect(0, 0, n.w, n.h);
  else ctx.roundRect(0, 0, n.w, n.h, typeof r === "number" ? Math.min(r, n.w / 2, n.h / 2) : r);
}

function fillAndStroke(
  ctx: Ctx,
  n: { fills: Paint[]; strokes: { paint: Paint; width: number }[] },
  w: number,
  h: number,
) {
  for (const f of n.fills) {
    const style = paintStyle(ctx, f, w, h);
    if (!style) continue;
    ctx.fillStyle = style;
    ctx.fill();
  }
  for (const s of n.strokes) stroke(ctx, s.paint, s.width, w, h);
}

function stroke(ctx: Ctx, paint: Paint, width: number, w: number, h: number) {
  const style = paintStyle(ctx, paint, w, h);
  if (!style || width <= 0) return;
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function layoutLines(ctx: Ctx, n: NodeOf<"text">) {
  const run = n.runs[0]!;
  ctx.font = `${run.italic ? "italic " : ""}${run.weight} ${run.size}px ${run.font}, sans-serif`;
  ctx.letterSpacing = `${run.spacing ?? 0}px`;
  const lines: string[] = [];
  // "\n" is a hard break; each paragraph wraps to the box width
  for (const para of n.runs
    .map((r) => r.text)
    .join("")
    .split("\n")) {
    let line = "";
    for (const word of para.split(/(\s+)/)) {
      const next = line + word;
      if (line && ctx.measureText(next).width > n.w && n.autoSize !== "width") {
        lines.push(line.trimEnd());
        line = word.trimStart();
      } else line = next;
    }
    lines.push(line);
  }
  return { lines, lineHeight: run.size * n.lineHeight, run };
}

function drawText(ctx: Ctx, n: NodeOf<"text">) {
  const { lines, lineHeight, run } = layoutLines(ctx, n);
  ctx.fillStyle = run.color;
  ctx.textBaseline = "top";
  const offset =
    n.valign === "middle"
      ? (n.h - lines.length * lineHeight) / 2
      : n.valign === "bottom"
        ? n.h - lines.length * lineHeight
        : 0;
  lines.forEach((text, i) => {
    const width = ctx.measureText(text).width;
    const x = n.align === "center" ? (n.w - width) / 2 : n.align === "right" ? n.w - width : 0;
    ctx.fillText(text, x, offset + i * lineHeight + (lineHeight - run.size) / 2);
  });
}
