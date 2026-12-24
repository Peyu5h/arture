"use client";

import { useChat } from "@ai-sdk/react";
import { Button } from "@arture/ui";
import { Shimmer } from "@arture/ui/agent";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type CSSProperties, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { images } from "@/lib/images";
import { drawThumbnail } from "../thumbnail";
import { current } from "../viewport";
import { type Designer, type Draft, stateOf } from "./designer";

// the page as its designer works on it; size is its long side in pixels
export function Live({
  d,
  size,
  ...css
}: {
  d: Designer;
  size: number;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { w, h } = d.engine.store.get(d.page)!;
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (ref.current) drawThumbnail(d.engine, d.page, ref.current, size);
      });
    };
    draw();
    const off = [d.engine.store.subscribe(draw), images.onLoad(draw)];
    document.fonts.addEventListener("loadingdone", draw);
    return () => {
      cancelAnimationFrame(frame);
      for (const o of off) o();
      document.fonts.removeEventListener("loadingdone", draw);
    };
  }, [d, size]);
  // sized before the first drawing, or it would be a blank square for a frame
  const k = size / Math.max(w, h);
  return <canvas ref={ref} width={w * k} height={h * k} {...css} />;
}

const arrow =
  "grid size-7 place-items-center rounded-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active";

// one draft over the canvas, where the page will be once it is picked
export function Stage({
  team,
  d,
  onShow,
  onUse,
}: {
  team: Draft[];
  d: Draft;
  onShow: (d: Draft) => void;
  onUse: () => void;
}) {
  const { messages, status, error } = useChat({ chat: d.chat, throttle: 50 });
  const { doing, drawn } = stateOf(d, messages, status, error);
  const over = current.vp?.canvas.parentElement;
  if (!over) return null;
  const { w, h } = d.engine.store.get(d.page)!;
  const at = team.indexOf(d);
  const go = (by: number) => onShow(team.at((at + by) % team.length)!);
  return createPortal(
    <section aria-label="Draft on the canvas" className="absolute inset-0 z-10 bg-canvas">
      {/* the margin a fitted page has, so a pick stays where it is */}
      <div className="absolute inset-12 flex items-center justify-center">
        <Live
          key={d.page}
          d={d}
          size={Math.min(1800, Math.max(w, h) * devicePixelRatio)}
          className="ring-1 ring-border"
          style={{ maxWidth: `min(100%, ${w}px)`, maxHeight: `min(100%, ${h}px)` }}
        />
      </div>
      <div className="absolute bottom-1.5 left-1/2 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-0.5 rounded-md border border-border bg-surface p-0.5 text-sm">
        <button type="button" aria-label="Previous draft" className={arrow} onClick={() => go(-1)}>
          <ChevronLeft size={16} strokeWidth={1.5} />
        </button>
        <span className="min-w-0 truncate px-1 font-medium">{d.direction.name}</span>
        <button type="button" aria-label="Next draft" className={arrow} onClick={() => go(1)}>
          <ChevronRight size={16} strokeWidth={1.5} />
        </button>
        {doing ? (
          <Shimmer className="max-w-52 truncate px-2 text-xs">{doing}</Shimmer>
        ) : (
          drawn && (
            <Button variant="primary" onClick={onUse}>
              Use this
            </Button>
          )
        )}
      </div>
    </section>,
    over,
  );
}
