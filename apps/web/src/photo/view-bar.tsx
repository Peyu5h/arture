import { cn, Tooltip } from "@arture/ui";
import { Spinner } from "@arture/ui/agent";
import { Minus, Plus, SquareSplitHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { iconBtn } from "@/editor/toolbar";
import { command } from "./commands";
import type { Session } from "./session";

const ic = { size: 14, strokeWidth: 1.25, absoluteStrokeWidth: true, "aria-hidden": true } as const;

// how large the picture is seen, and how it was before
export function ViewBar({ s }: { s: Session }) {
  const [zoom, setZoom] = useState(s.camera.zoom);
  useEffect(() => s.onDraw(() => setZoom(s.camera.zoom)), [s]);
  const { w, h } = s.photo.size;
  const button = (id: string, Icon: typeof Plus) => {
    const c = command(id);
    return (
      <Tooltip label={c.label} keys={c.keys}>
        <button type="button" aria-label={c.label} onClick={() => c.run(s)} className={iconBtn}>
          <Icon {...ic} />
        </button>
      </Tooltip>
    );
  };
  return (
    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center rounded-md border border-border bg-surface p-0.5">
      {button("zoom-out", Minus)}
      <button
        type="button"
        title="Fit in the window"
        onClick={() => s.camera.fit(s.photo.size)}
        className="h-8 w-12 rounded-sm text-center text-xs tabular-nums hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
      >
        {Math.round(zoom * 100)}%
      </button>
      {button("zoom-in", Plus)}
      <span className="mx-1 h-4 w-px bg-border" />
      <Tooltip label="Before the edits" keys={command("before").keys}>
        <button
          type="button"
          aria-label="Before the edits"
          aria-pressed={s.before}
          onClick={() => s.compare(!s.before)}
          className={cn(iconBtn, s.before && "bg-accent text-accent-fg hover:bg-accent-hover")}
        >
          <SquareSplitHorizontal {...ic} />
        </button>
      </Tooltip>
      <button
        type="button"
        title="Change the size"
        onClick={() => s.set("window", "picture")}
        className="h-8 whitespace-nowrap rounded-sm px-2 text-fg-muted text-xs tabular-nums hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring max-sm:hidden"
      >
        {w} × {h}
      </button>
      {s.busy && (
        <span
          role="status"
          className="flex items-center gap-1.5 border-border border-l px-2 text-xs"
        >
          <Spinner className="size-3" />
          {s.busy}
        </span>
      )}
      {s.stop && (
        <button
          type="button"
          onClick={s.stop}
          className="h-8 rounded-sm px-2 text-fg-muted text-xs hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          Stop
        </button>
      )}
    </div>
  );
}
