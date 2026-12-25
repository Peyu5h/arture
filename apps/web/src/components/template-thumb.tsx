"use client";

import { cn } from "@arture/ui";
import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Card } from "./cards";

const SIZE = 480;
const sized = (t: { w: number; h: number }) => {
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
export function renderThumb(slug: string) {
  const hit = cache.get(slug);
  if (hit) return hit;
  const job = queue
    .then(idle)
    .then(() =>
      Promise.all([
        import("@arture/engine"),
        import("@arture/templates"),
        import("@/lib/font-catalogue"),
        import("@/lib/images"),
      ]),
    )
    .then(async ([{ Engine, renderPage }, { drawing, getTemplate }, fonts, { images }]) => {
      const t = getTemplate(slug)!;
      const engine = new Engine();
      const page = engine.addPage(t.w, t.h, t.background);
      (await drawing(t))(engine, page);
      const runs = [...engine.store.all()].flatMap((n) => (n.type === "text" ? n.runs : []));
      const ok = await Promise.all([
        ...[...new Set(runs.map((r) => r.font))].map(fonts.ensureFont),
        fonts.ensureScripts(runs.map((r) => r.text)),
      ]);
      await images.ready(engine);
      // a thumbnail drawn with fallback fonts is shown but not kept
      if (ok.includes(false)) cache.delete(slug);
      const { width, height } = sized(t);
      const zoom = width / t.w;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      renderPage(ctx, engine.store, page, { x: 0, y: 0, zoom, dpr: 1 }, undefined, images.get);
      return canvas.toDataURL("image/webp", 0.85);
    })
    .catch(() => {
      cache.delete(slug);
      return null;
    });
  queue = job;
  cache.set(slug, job);
  return job;
}

export function TemplateThumb({ card, className }: { card: Card; className?: string }) {
  return card.src ? (
    // biome-ignore lint/performance/noImgElement: fixed-size picture made at build time
    <img
      src={card.src}
      alt=""
      {...sized(card)}
      loading="lazy"
      decoding="async"
      className={cn("h-auto max-h-full w-auto max-w-full bg-surface-hover", className)}
    />
  ) : (
    <LiveThumb card={card} className={className} />
  );
}

function LiveThumb({ card, className }: { card: Card; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const ref = useRef<HTMLSpanElement>(null);
  const near = useInView(ref, { once: true, margin: "800px" });
  useEffect(() => {
    if (!near) return;
    let live = true;
    void renderThumb(card.slug).then((url) => live && setSrc(url));
    return () => {
      live = false;
    };
  }, [card.slug, near]);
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
      style={{ aspectRatio: `${card.w} / ${card.h}`, height: "100%" }}
    />
  );
}
