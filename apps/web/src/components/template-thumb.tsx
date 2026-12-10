"use client";

import type { Template } from "@arture/templates";
import { cn } from "@arture/ui";
import { useEffect, useState } from "react";
import { loadCanvasFonts } from "@/lib/canvas-fonts";

const SIZE = 480;
const cache = new Map<string, Promise<string | null>>();

// drawn by the real engine so a thumbnail always matches what opens; loaded lazily for the landing
function render(t: Template) {
  const hit = cache.get(t.slug);
  if (hit) return hit;
  const job = Promise.all([
    import("@arture/engine"),
    import("@arture/templates"),
    loadCanvasFonts(),
  ]).then(([{ applyOps, Engine, renderPage }, { templateBatch }]) => {
    const engine = new Engine();
    const page = engine.addPage(t.w, t.h, t.background);
    applyOps(engine, templateBatch(t, page));
    const zoom = SIZE / Math.max(t.w, t.h);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(t.w * zoom);
    canvas.height = Math.round(t.h * zoom);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    renderPage(ctx, engine.store, page, { x: 0, y: 0, zoom, dpr: 1 });
    return canvas.toDataURL("image/webp", 0.85);
  });
  cache.set(t.slug, job);
  return job;
}

export function TemplateThumb({ template, className }: { template: Template; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void render(template).then((url) => live && setSrc(url));
    return () => {
      live = false;
    };
  }, [template]);
  return src ? (
    // biome-ignore lint/performance/noImgElement: engine-rendered data url
    <img src={src} alt="" className={cn("h-auto max-h-full w-auto max-w-full", className)} />
  ) : (
    <span
      aria-hidden
      className={cn("block max-h-full max-w-full animate-pulse bg-surface-hover", className)}
      style={{ aspectRatio: `${template.w} / ${template.h}`, height: "100%" }}
    />
  );
}
