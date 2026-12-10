"use client";

import { cn, Tooltip } from "@arture/ui";
import { Circle, Frame, Hand, Minus, MousePointer2, Plus, Square, Type } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Tool, UiState, Viewport } from "./viewport";

const TOOLS: { id: Tool; label: string; key: string; Icon: typeof Square }[] = [
  { id: "select", label: "Select", key: "V", Icon: MousePointer2 },
  { id: "hand", label: "Hand", key: "H", Icon: Hand },
  { id: "frame", label: "Frame", key: "F", Icon: Frame },
  { id: "rect", label: "Rectangle", key: "R", Icon: Square },
  { id: "ellipse", label: "Ellipse", key: "O", Icon: Circle },
  { id: "text", label: "Text box", key: "T", Icon: Type },
];
const btn =
  "rail-btn grid size-8 place-items-center rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active";

// floating tools and zoom; steps aside while the canvas is being dragged
export function Dock({ vp, ui }: { vp: Viewport; ui: UiState }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      vp.onPaint(() => {
        if (ref.current) ref.current.dataset.busy = String(vp.busy);
      }),
    [vp],
  );
  return (
    <div
      ref={ref}
      className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-md border border-border bg-surface-raised p-1 shadow-float transition-[opacity,translate] duration-200 data-[busy=true]:pointer-events-none data-[busy=true]:translate-y-2 data-[busy=true]:opacity-0"
    >
      {TOOLS.map(({ id, label, key, Icon }) => (
        <Tooltip key={id} label={label} keys={key}>
          <button
            type="button"
            aria-label={label}
            aria-pressed={ui.tool === id}
            onClick={() => vp.setTool(id)}
            className={cn(
              btn,
              id === "hand" && "max-md:hidden",
              ui.tool === id &&
                "bg-accent text-accent-fg hover:bg-accent-hover hover:text-accent-fg",
            )}
          >
            <Icon size={16} strokeWidth={1.5} absoluteStrokeWidth />
          </button>
        </Tooltip>
      ))}
      <span className="mx-1 h-5 w-px bg-border" />
      <button
        type="button"
        aria-label="Zoom out"
        onClick={() => vp.zoomTo(ui.zoom / 1.25)}
        className={btn}
      >
        <Minus size={14} strokeWidth={1.5} />
      </button>
      <button
        type="button"
        onClick={() => vp.fit()}
        title="Zoom to fit (Shift 1)"
        className="h-8 w-11 rounded-sm text-center text-xs tabular-nums hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
      >
        {Math.round(ui.zoom * 100)}%
      </button>
      <button
        type="button"
        aria-label="Zoom in"
        onClick={() => vp.zoomTo(ui.zoom * 1.25)}
        className={btn}
      >
        <Plus size={14} strokeWidth={1.5} />
      </button>
    </div>
  );
}
