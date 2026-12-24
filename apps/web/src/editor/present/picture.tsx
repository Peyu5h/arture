"use client";

import type { Engine } from "@arture/engine";
import { cn } from "@arture/ui";
import { type CSSProperties, useEffect, useRef } from "react";
import { onFontLoad } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { drawSlide, touches } from "./draw";

// a slide drawn into whatever box it is given; draws only while on screen, a beat after an edit
export function SlidePicture({
  engine,
  id,
  className,
  style,
}: {
  engine: Engine;
  id: string;
  className?: string;
  style?: CSSProperties | undefined;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const host = box.current!;
    let seen = false;
    let stale = true;
    let timer = 0;
    const draw = () => {
      clearTimeout(timer);
      stale = !seen || !host.clientWidth;
      if (!stale) drawSlide(engine, id, canvas.current!, host.clientWidth, host.clientHeight);
    };
    const later = () => {
      stale = true;
      clearTimeout(timer);
      timer = window.setTimeout(draw, 250);
    };
    const ro = new ResizeObserver(draw);
    const io = new IntersectionObserver(
      (list) => {
        seen = list.at(-1)!.isIntersecting;
        if (seen && stale) draw();
      },
      { rootMargin: "300px" },
    );
    ro.observe(host);
    io.observe(host);
    const offs = [
      engine.store.subscribe((changed) => touches(engine, id, changed) && later()),
      images.onLoad(later),
      onFontLoad(later),
    ];
    return () => {
      clearTimeout(timer);
      ro.disconnect();
      io.disconnect();
      for (const off of offs) off();
    };
  }, [engine, id]);
  return (
    <span ref={box} style={style} className={cn("relative block overflow-hidden", className)}>
      <canvas ref={canvas} aria-hidden />
    </span>
  );
}
