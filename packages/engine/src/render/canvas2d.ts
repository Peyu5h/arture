import {
  isCutout,
  mirrored,
  type Node,
  type NodeOf,
  type Paint,
  type Stroke,
} from "@arture/schema";
import type { DocStore } from "../doc-store";
import { drawText } from "./draw-text";
import { adjustFilter, drawWithEffects, fitRect, paintStyle, sourceSize } from "./paint";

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
  // false draws over what is there, so several pages can share one canvas
  clear = true,
) {
  const base = store.get(pageId);
  if (base?.type !== "page") return;
  // a preview of the page itself can swap its background, e.g. transparent export
  const page = { ...base, ...preview.get(pageId) } as typeof base;
  const { canvas } = ctx;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (clear) ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(
    view.zoom * view.dpr,
    0,
    0,
    view.zoom * view.dpr,
    -view.x * view.zoom * view.dpr,
    -view.y * view.zoom * view.dpr,
  );
  ctx.fillStyle = paintStyle(ctx, page.background, page.w, page.h) ?? "#ffffff";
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
    if (n.blend) ctx.globalCompositeOperation = n.blend;
    ctx.translate(n.x + n.w / 2, n.y + n.h / 2);
    if (n.rotation) ctx.rotate((n.rotation * Math.PI) / 180);
    ctx.translate(-n.w / 2, -n.h / 2);
    drawLocal(ctx, store, n, preview, image);
    ctx.restore();
  }
}

// one node and its children in the node's own box (0,0 to w,h); exporters draw single nodes with it
export function drawLocal(
  ctx: Ctx,
  store: DocStore,
  n: Node,
  preview: Preview = new Map(),
  image?: ImageSource,
) {
  const [fx, fy] = mirrored(n);
  if (fx < 0 || fy < 0) {
    ctx.translate((n.w * (1 - fx)) / 2, (n.h * (1 - fy)) / 2);
    ctx.scale(fx, fy);
  }
  if (n.effects?.length)
    drawWithEffects(
      ctx,
      n.effects,
      () => silhouette(ctx, n, image),
      () => drawNode(ctx, n, image),
    );
  else drawNode(ctx, n, image);
  if (n.type === "frame" && n.clip) {
    ctx.beginPath();
    ctx.rect(0, 0, n.w, n.h);
    ctx.clip();
  }
  if (n.type === "frame" || n.type === "group") drawChildren(ctx, store, n.id, preview, image);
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
      for (const s of n.strokes) stroke(ctx, s, n.w, n.h);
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
        ctx.setLineDash(s.dash ?? []);
        ctx.stroke(path);
      }
      return;
    }
    case "image": {
      const src = image?.(n.asset);
      if (src) {
        const size = sourceSize(src);
        const r = fitRect(size.w, size.h, n.w, n.h, n.fit, n.crop);
        clipImage(ctx, n);
        const tones = adjustFilter(n.adjust);
        // a blur set by the layer's effects stays in front
        if (tones) ctx.filter = [ctx.filter, tones].filter((f) => f && f !== "none").join(" ");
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

function maskPath(n: NodeOf<"image">) {
  const p = new Path2D();
  p.addPath(new Path2D(n.mask), new DOMMatrix([n.w / 100, 0, 0, n.h / 100, 0, 0]));
  return p;
}

function clipImage(ctx: Ctx, n: NodeOf<"image">) {
  if (n.mask) return ctx.clip(maskPath(n));
  if (!n.radius) return;
  ctx.beginPath();
  ctx.roundRect(0, 0, n.w, n.h, n.radius);
  ctx.clip();
}

// one paint is enough to cast a shadow; images use their box so a rounded clip cannot cut it
function silhouette(ctx: Ctx, n: Node, image?: ImageSource) {
  // a photo casts the shadow of its frame, a cut-out or a drawing its own
  if (n.type === "image" && !isCutout(n) && !n.asset.endsWith(".svg")) {
    ctx.fillStyle = "#000";
    if (n.mask) ctx.fill(maskPath(n));
    else {
      ctx.beginPath();
      ctx.roundRect(0, 0, n.w, n.h, n.radius ?? 0);
      ctx.fill();
    }
  } else if ("fills" in n && n.fills.length)
    drawNode(ctx, { ...n, fills: n.fills.slice(0, 1), strokes: [] } as Node, image);
  else drawNode(ctx, n, image);
}

function shapePath(ctx: Ctx, n: NodeOf<"rect"> | NodeOf<"frame">) {
  ctx.beginPath();
  const r = n.radius;
  if (r === 0) ctx.rect(0, 0, n.w, n.h);
  else ctx.roundRect(0, 0, n.w, n.h, typeof r === "number" ? Math.min(r, n.w / 2, n.h / 2) : r);
}

function fillAndStroke(ctx: Ctx, n: { fills: Paint[]; strokes: Stroke[] }, w: number, h: number) {
  for (const f of n.fills) {
    const style = paintStyle(ctx, f, w, h);
    if (!style) continue;
    ctx.fillStyle = style;
    ctx.fill();
  }
  for (const s of n.strokes) stroke(ctx, s, w, h);
}

function stroke(ctx: Ctx, { paint, width, dash = [] }: Stroke, w: number, h: number) {
  const style = paintStyle(ctx, paint, w, h);
  if (!style || width <= 0) return;
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
}
