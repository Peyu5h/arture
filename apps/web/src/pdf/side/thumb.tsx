import { useEffect, useRef } from "react";
import { images } from "@/lib/images";
import type { PageNode, PdfSession } from "../session";

const WIDTH = 124;

// a page in small, drawn while it is in sight and again whenever something on it changes
export function Thumb({ s, page }: { s: PdfSession; page: PageNode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { id, w, h } = page;
  // a tall page is no taller than two wide ones
  const width = Math.min(WIDTH, (WIDTH * 2 * w) / h);
  const height = (width * h) / w;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let seen = false;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const ctx = el.getContext("2d");
      if (!ctx || !s.engine.store.has(id)) return;
      const dpr = window.devicePixelRatio || 1;
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      ctx.imageSmoothingQuality = "high";
      const view = { x: 0, y: 0, zoom: width / w, dpr };
      s.draw(ctx, s.engine.store, id, view, undefined, images.get);
    };
    const later = () => {
      if (seen && !frame) frame = requestAnimationFrame(paint);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = !!e?.isIntersecting;
      later();
    });
    io.observe(el);
    const offs = [
      s.onDraw(later),
      images.onLoad(later),
      s.engine.store.subscribe((ids) => {
        if (ids.has(id) || s.engine.store.descendants(id).some((d) => ids.has(d))) later();
        // a layer that is gone no longer says which page it was on
        else if ([...ids].some((x) => !s.engine.store.has(x))) later();
      }),
    ];
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      for (const off of offs) off();
    };
  }, [s, id, w, width, height]);
  return <canvas ref={ref} aria-hidden style={{ width, height }} className="block bg-white" />;
}
