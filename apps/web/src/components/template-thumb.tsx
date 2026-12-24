"use client";

import type { Template } from "@arture/templates";
import { cn } from "@arture/ui";
import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { loadCanvasFonts } from "@/lib/canvas-fonts";
import { ensureFont, ensureScripts } from "@/lib/font-catalogue";
import { staticThumb } from "./thumbs";

const SIZE = 480;
const sized = (t: Template) => {
  const zoom = SIZE / Math.max(t.w, t.h);
  return { width: Math.round(t.w * zoom), height: Math.round(t.h * zoom) };
};
const cache = new Map<string, Promise<string | null>>();
// one render at a time, each after the browser goes idle, so scrolling never stalls
let queue: Promise<unknown> = Promise.resolve();
const idle = () =>
  new Promise<void>((r) =>
    "requestIdleCallback" in window
      ? requestIdleCallback(() => r(), { timeout: 300 })
      : setTimeout(r, 16),
  );

// drawn by the real engine so a thumbnail always matches what opens; loaded lazily, and only
// for templates without a pre-rendered picture (scripts/thumbs.mjs makes those)
export function renderThumb(t: Template) {
  const hit = cache.get(t.slug);
  if (hit) return hit;
  const job = queue
    .then(idle)
    .then(() =>
      Promise.all([import("@arture/engine"), import("@arture/templates"), loadCanvasFonts()]),
    )
    .then(async ([{ applyOps, Engine, renderPage }, { templateBatch }, fonts]) => {
      // a thumbnail drawn with fallback fonts is shown but not kept
      if (!fonts) cache.delete(t.slug);
      const engine = new Engine();
      const page = engine.addPage(t.w, t.h, t.background);
      applyOps(engine, templateBatch(t, page));
      const runs = [...engine.store.all()].flatMap((n) => (n.type === "text" ? n.runs : []));
      await Promise.all([
        ...[...new Set(runs.map((r) => r.font))].map(ensureFont),
        ensureScripts(runs.map((r) => r.text)),
      ]);
      const { width, height } = sized(t);
      const zoom = width / t.w;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      renderPage(ctx, engine.store, page, { x: 0, y: 0, zoom, dpr: 1 });
      return canvas.toDataURL("image/webp", 0.85);
    })
    .catch(() => {
      cache.delete(t.slug);
      return null;
    });
  queue = job;
  cache.set(t.slug, job);
  return job;
}

export function TemplateThumb({ template, className }: { template: Template; className?: string }) {
  const url = staticThumb(template);
  return url ? (
    // biome-ignore lint/performance/noImgElement: fixed-size picture made at build time
    <img
      src={url}
      alt=""
      {...sized(template)}
      loading="lazy"
      decoding="async"
      className={cn("h-auto max-h-full w-auto max-w-full bg-surface-hover", className)}
    />
  ) : (
    <LiveThumb template={template} className={className} />
  );
}

function LiveThumb({ template, className }: { template: Template; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const ref = useRef<HTMLSpanElement>(null);
  const near = useInView(ref, { once: true, margin: "800px" });
  useEffect(() => {
    if (!near) return;
    let live = true;
    void renderThumb(template).then((url) => live && setSrc(url));
    return () => {
      live = false;
    };
  }, [template, near]);
  return src ? (
    // biome-ignore lint/performance/noImgElement: engine-rendered data url
    <img
      src={src}
      alt=""
      className={cn(
        "h-auto max-h-full w-auto max-w-full animate-in fade-in duration-300",
        className,
      )}
    />
  ) : (
    <span
      ref={ref}
      aria-hidden
      className={cn("block max-h-full max-w-full bg-surface-hover", className)}
      style={{ aspectRatio: `${template.w} / ${template.h}`, height: "100%" }}
    />
  );
}
