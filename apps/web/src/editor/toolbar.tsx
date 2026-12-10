"use client";

import { cn, Tooltip } from "@arture/ui";
import { Circle, Frame, Hand, Minus, MousePointer2, Plus, Square, Type } from "lucide-react";
import type { Tool, UiState, Viewport } from "./viewport";

const TOOLS: { id: Tool; label: string; key: string; Icon: typeof Square }[] = [
  { id: "select", label: "Select", key: "V", Icon: MousePointer2 },
  { id: "hand", label: "Hand", key: "H", Icon: Hand },
  { id: "frame", label: "Frame", key: "F", Icon: Frame },
  { id: "rect", label: "Rectangle", key: "R", Icon: Square },
  { id: "ellipse", label: "Ellipse", key: "O", Icon: Circle },
  { id: "text", label: "Text box", key: "T", Icon: Type },
];
export const iconBtn =
  "grid size-8 place-items-center rounded-sm text-fg transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active disabled:text-fg-disabled disabled:hover:bg-transparent";
const ic = { size: 17, strokeWidth: 1.25, absoluteStrokeWidth: true } as const;

export function Tools({ vp, ui }: { vp: Viewport; ui: UiState }) {
  return (
    <div role="toolbar" aria-label="Tools" className="flex items-center gap-0.5">
      {TOOLS.map(({ id, label, key, Icon }) => (
        <Tooltip key={id} label={label} keys={key}>
          <button
            type="button"
            aria-label={label}
            aria-pressed={ui.tool === id}
            data-anim={id}
            onClick={() => vp.setTool(id)}
            className={cn(
              iconBtn,
              "anim",
              ui.tool === id && "bg-accent text-accent-fg hover:bg-accent-hover",
            )}
          >
            <Icon {...ic} />
          </button>
        </Tooltip>
      ))}
    </div>
  );
}

export function Zoom({ vp, ui }: { vp: Viewport; ui: UiState }) {
  return (
    <div className="flex items-center">
      <button
        type="button"
        aria-label="Zoom out"
        onClick={() => vp.zoomTo(ui.zoom / 1.25)}
        className={iconBtn}
      >
        <Minus size={14} strokeWidth={1.25} absoluteStrokeWidth />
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
        className={iconBtn}
      >
        <Plus size={14} strokeWidth={1.25} absoluteStrokeWidth />
      </button>
    </div>
  );
}
