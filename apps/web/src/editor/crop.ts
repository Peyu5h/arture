import { type Engine, fitRect, sourceSize } from "@arture/engine";
import { mirrored, type Node } from "@arture/schema";
import { images } from "@/lib/images";
import type { Box } from "./geometry";
import { on, typing } from "./on";
import type { Viewport } from "./viewport";

type Image = Extract<Node, { type: "image" }>;
type Crop = { x: number; y: number; zoom: number };

// the whole photo and its visible part, in the units of the frame box `b` (screen pixels here)
export function cropGeometry(n: Image, sw: number, sh: number, b: Box) {
  const c = n.crop ?? { x: 0.5, y: 0.5, zoom: 1 };
  const r = fitRect(sw, sh, n.w, n.h, "crop", c);
  const k = n.w / r.sw;
  const s = b.w / n.w;
  return {
    full: { x: b.x - r.sx * k * s, y: b.y - r.sy * k * s, w: sw * k * s, h: sh * k * s },
    // photo pixels per box unit, to turn a drag into a focus change
    perUnit: 1 / (k * s),
    r,
    c,
  };
}

// moves the photo by (dx, dy) box units; the focus is the centre of what stays in view
export function panCrop(n: Image, sw: number, sh: number, b: Box, dx: number, dy: number): Crop {
  const { perUnit, r, c } = cropGeometry(n, sw, sh, b);
  const [fx, fy] = mirrored(n);
  const sx = Math.min(sw - r.sw, Math.max(0, r.sx - dx * fx * perUnit));
  const sy = Math.min(sh - r.sh, Math.max(0, r.sy - dy * fy * perUnit));
  const round = (v: number) => Math.round(v * 1000) / 1000;
  return { x: round((sx + r.sw / 2) / sw), y: round((sy + r.sh / 2) / sh), zoom: c.zoom };
}

// double-click a filled photo to drag it inside its frame and scroll to zoom; esc, enter or a
// click outside ends it. capture listeners run before the viewport's own on the same canvas
export function cropMode(canvas: HTMLCanvasElement, vp: Viewport, engine: Engine) {
  let id: string | null = null;
  let drag: { x: number; y: number; start: Image } | null = null;
  let live: Crop | null = null;
  const node = () => {
    const n = id ? engine.store.get(id) : undefined;
    return n?.type === "image" && n.fit === "crop" ? n : null;
  };
  const size = (n: Image) => {
    const src = images.get(n.asset);
    return src ? sourceSize(src) : null;
  };
  const stop = (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const exit = () => {
    id = null;
    drag = null;
    canvas.style.cursor = "";
    vp.invalidate();
  };
  const show = (n: Image, c: Crop) => {
    live = c;
    vp.setPreview(n.id, { crop: c });
  };
  const commit = (n: Image) => {
    vp.setPreview(n.id, null);
    if (live) vp.apply("Crop", [{ op: "update", id: n.id, props: { crop: live } }]);
    live = null;
  };
  const pos = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const inside = (e: MouseEvent) => {
    const b = id ? vp.screenBox(id) : null;
    const p = pos(e);
    return !!b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  };

  const enter = (n: Image) => {
    id = n.id;
    engine.select([n.id]);
    canvas.style.cursor = "move";
    vp.invalidate();
  };
  vp.startCrop = (which) => {
    const n = engine.store.get(which);
    if (n?.type !== "image" || n.locked) return;
    if (n.fit !== "crop")
      vp.apply("Image fit", [{ op: "update", id: which, props: { fit: "crop" } }]);
    enter(n);
  };

  const offs = [
    on(
      canvas,
      "dblclick",
      (e) => {
        const hit = engine.store.get(vp.hitAt(e) ?? "");
        if (hit?.type !== "image" || hit.fit !== "crop" || hit.locked) return;
        stop(e);
        enter(hit);
      },
      { capture: true },
    ),
    on(
      canvas,
      "pointerdown",
      (e) => {
        const n = node();
        if (!n) return;
        if (e.button !== 0 || !inside(e)) return exit();
        stop(e);
        canvas.setPointerCapture(e.pointerId);
        drag = { ...pos(e), start: n };
      },
      { capture: true },
    ),
    on(
      canvas,
      "pointermove",
      (e) => {
        const n = node();
        if (!n || !drag) return;
        stop(e);
        const s = size(drag.start);
        const b = vp.screenBox(n.id);
        if (!s || !b) return;
        const p = pos(e);
        show(n, panCrop(drag.start, s.w, s.h, b, p.x - drag.x, p.y - drag.y));
      },
      { capture: true },
    ),
    on(
      canvas,
      "pointerup",
      (e) => {
        const n = node();
        if (!n || !drag) return;
        stop(e);
        drag = null;
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
        commit(n);
      },
      { capture: true },
    ),
    on(
      canvas,
      "wheel",
      (e) => {
        const n = node();
        if (!n || !inside(e)) return;
        stop(e);
        const c = live ?? n.crop ?? { x: 0.5, y: 0.5, zoom: 1 };
        const zoom =
          Math.round(Math.min(8, Math.max(1, c.zoom * Math.exp(-e.deltaY * 0.002))) * 100) / 100;
        show(n, { ...c, zoom });
        clearTimeout(wheelEnd);
        wheelEnd = window.setTimeout(() => commit(n), 250);
      },
      { capture: true, passive: false },
    ),
    on(
      window,
      "keydown",
      (e) => {
        if (!node() || typing(e.target) || (e.key !== "Escape" && e.key !== "Enter")) return;
        stop(e);
        exit();
      },
      { capture: true },
    ),
    vp.onPaint(() => {
      const n = node();
      if (!n) return;
      const src = images.get(n.asset);
      const b = vp.screenBox(n.id);
      if (!src || !b) return;
      const shown = live ? { ...n, crop: live } : n;
      const s = sourceSize(src);
      const { full } = cropGeometry(shown, s.w, s.h, b);
      const ctx = canvas.getContext("2d")!;
      const dpr = window.devicePixelRatio || 1;
      const [fx, fy] = mirrored(n);
      const [mx, my] = [(2 * b.x + b.w) * (1 - fx), (2 * b.y + b.h) * (1 - fy)];
      const place = () =>
        ctx.setTransform(dpr * fx, 0, 0, dpr * fy, (dpr * mx) / 2, (dpr * my) / 2);
      ctx.save();
      place();
      // the hidden part of the photo, dimmed around the frame
      ctx.beginPath();
      ctx.rect(full.x, full.y, full.w, full.h);
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip("evenodd");
      ctx.globalAlpha = 0.35;
      ctx.drawImage(src, full.x, full.y, full.w, full.h);
      ctx.restore();
      ctx.save();
      place();
      ctx.strokeStyle =
        getComputedStyle(canvas).getPropertyValue("--selection").trim() || "#e5532d";
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(
        Math.round(full.x) + 0.5,
        Math.round(full.y) + 0.5,
        Math.round(full.w),
        Math.round(full.h),
      );
      ctx.restore();
    }),
  ];
  let wheelEnd = 0;
  return () => {
    clearTimeout(wheelEnd);
    for (const o of offs) o();
  };
}
