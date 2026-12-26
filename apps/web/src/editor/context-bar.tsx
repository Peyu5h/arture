"use client";

import type { Node } from "@arture/schema";
import { cn, Popover, PopoverContent, PopoverTrigger, Tooltip } from "@arture/ui";
import { Copy, Crop, SlidersHorizontal, SquareRoundCorner, Trash2 } from "lucide-react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { duplicate, remove } from "./actions";
import type { Ctx } from "./commands";
import { barTop } from "./geometry";
import { Corners, editing } from "./look-props";
import { MoreMenu } from "./menus";
import { CutoutButton } from "./photo-edits";
import { activeText } from "./text/active";
import { TextControls } from "./text/text-controls";
import type { UiState } from "./viewport";

const btn =
  "grid size-7 shrink-0 place-items-center rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active";
const word =
  "h-7 shrink-0 rounded-sm px-2 font-medium text-xs transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active disabled:pointer-events-none disabled:opacity-50";
const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

// floats above the selection with the edits people reach for most; hidden while dragging
export function ContextBar({
  ctx,
  ui,
  onAsk,
  settings,
  onSettings,
}: {
  ctx: Ctx;
  ui: UiState;
  onAsk: () => void;
  // they are open beside the canvas
  settings: boolean;
  onSettings: () => void;
}) {
  const { vp, engine } = ctx;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      vp.onPaint(() => {
        const el = ref.current;
        const r = vp.selectionRect();
        if (!el) return;
        if (!r || vp.busy) {
          el.dataset.hidden = "true";
          return;
        }
        const host = el.parentElement!.getBoundingClientRect();
        const w = el.offsetWidth;
        const x = Math.min(Math.max(8, r.x + r.w / 2 - w / 2), host.width - w - 8);
        const page = (vp.stacked && vp.screenBox(vp.pageId)) || undefined;
        const y = barTop(r, el.offsetHeight, { w: host.width, h: host.height }, page);
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        el.dataset.hidden = "false";
      }),
    [vp],
  );
  const kind =
    ui.selection.length === 1 ? engine.store.get(ui.selection[0]!)?.type : ui.selection.length;
  // the bar changes width with its controls; place it again once react has drawn them
  useLayoutEffect(() => {
    if (kind !== null) vp.invalidate();
  }, [vp, kind]);
  const nodes = ui.selection.map((id) => engine.store.get(id)).filter((n): n is Node => !!n);
  const n = nodes.length === 1 ? nodes[0] : undefined;
  const color = n && "fills" in n && n.fills[0]?.t === "solid" ? n.fills[0].color : undefined;
  const setColor = (c: string) =>
    n &&
    vp.apply("Fill", [{ op: "update", id: n.id, props: { fills: [{ t: "solid", color: c }] } }]);

  return (
    <div
      ref={ref}
      data-hidden="true"
      role="toolbar"
      aria-label="Selection"
      // keep the text editor focused while its selection is styled from here
      onMouseDown={(e) => {
        if (activeText.get() && !(e.target instanceof HTMLInputElement)) e.preventDefault();
      }}
      className="absolute top-0 left-0 z-10 flex max-w-[calc(100%-16px)] items-center gap-0.5 overflow-x-auto rounded-md [scrollbar-width:none] border border-border bg-surface-raised p-1 shadow-float transition-opacity duration-150 data-[hidden=true]:pointer-events-none data-[hidden=true]:opacity-0"
    >
      <button type="button" onClick={onAsk} className={word}>
        Ask Arture
      </button>
      <span className="mx-0.5 h-5 w-px shrink-0 bg-border" />
      {color && (
        <label className={cn(btn, "relative")} title="Colour">
          <span className="size-4 rounded-full ring-1 ring-fg/25" style={{ background: color }} />
          <input
            type="color"
            aria-label="Colour"
            value={color.slice(0, 7)}
            onChange={(e) => setColor(e.target.value)}
            className="absolute inset-0 size-full opacity-0"
          />
        </label>
      )}
      {n?.type === "image" && (
        <>
          <CutoutButton n={n} className={word} onFail={onSettings} />
          {!n.locked && (
            <Tooltip label="Crop">
              <button
                type="button"
                aria-label="Crop"
                className={btn}
                onClick={() => vp.startCrop(n.id)}
              >
                <Crop {...ic} />
              </button>
            </Tooltip>
          )}
        </>
      )}
      {n && "radius" in n && (
        <Popover>
          <PopoverTrigger aria-label="Corners" title="Corners" className={btn}>
            <SquareRoundCorner {...ic} />
          </PopoverTrigger>
          <PopoverContent align="center" className="w-60 px-3 py-2">
            <Corners n={n} edit={editing(vp, n.id)} />
          </PopoverContent>
        </Popover>
      )}
      {n?.type === "text" && <TextControls vp={vp} n={n} btn={btn} />}
      {(color || n?.type === "text" || n?.type === "image") && (
        <span className="mx-0.5 h-5 w-px bg-border" />
      )}
      <Tooltip label="Duplicate" keys="Mod D">
        <button
          type="button"
          aria-label="Duplicate"
          className={btn}
          onClick={() => duplicate(vp, engine)}
        >
          <Copy {...ic} />
        </button>
      </Tooltip>
      <Tooltip label="Delete" keys="Del">
        <button
          type="button"
          aria-label="Delete"
          className={cn(btn, "hover:text-danger")}
          onClick={() => remove(vp, engine)}
        >
          <Trash2 {...ic} />
        </button>
      </Tooltip>
      {!settings && (
        <Tooltip label="All settings" keys="Mod .">
          <button type="button" aria-label="All settings" className={btn} onClick={onSettings}>
            <SlidersHorizontal {...ic} />
          </button>
        </Tooltip>
      )}
      <MoreMenu ctx={ctx} className={btn} />
    </div>
  );
}
