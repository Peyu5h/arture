"use client";

import type { Engine } from "@arture/engine";
import type { Node } from "@arture/schema";
import { FONTS } from "@arture/templates";
import { cn, Tooltip } from "@arture/ui";
import { ArrowDownToLine, ArrowUpToLine, Copy, Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { duplicate, remove, reorder } from "./actions";
import type { UiState, Viewport } from "./viewport";

const btn =
  "grid size-7 place-items-center rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active";
const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

// floats above the selection with the edits people reach for most; hidden while dragging
export function ContextBar({ vp, engine, ui }: { vp: Viewport; engine: Engine; ui: UiState }) {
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
        const above = r.y - el.offsetHeight - 12;
        const y = above > 8 ? above : Math.min(r.y + r.h + 12, host.height - el.offsetHeight - 64);
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        el.dataset.hidden = "false";
      }),
    [vp],
  );
  const nodes = ui.selection.map((id) => engine.store.get(id)).filter((n): n is Node => !!n);
  const n = nodes.length === 1 ? nodes[0] : undefined;
  const color =
    n?.type === "text"
      ? n.runs[0]?.color
      : n && "fills" in n && n.fills[0]?.t === "solid"
        ? n.fills[0].color
        : undefined;
  const setColor = (c: string) => {
    if (!n) return;
    if (n.type === "text")
      vp.apply("Text colour", [
        { op: "update", id: n.id, props: { runs: n.runs.map((r) => ({ ...r, color: c })) } },
      ]);
    else
      vp.apply("Fill", [{ op: "update", id: n.id, props: { fills: [{ t: "solid", color: c }] } }]);
  };
  const size = n?.type === "text" ? n.runs[0]!.size : 0;
  const setSize = (s: number) =>
    n?.type === "text" &&
    vp.apply("Text size", [
      {
        op: "update",
        id: n.id,
        props: { runs: n.runs.map((r) => ({ ...r, size: Math.max(4, Math.round(s)) })) },
      },
    ]);

  return (
    <div
      ref={ref}
      data-hidden="true"
      role="toolbar"
      aria-label="Selection"
      className="absolute top-0 left-0 z-10 flex items-center gap-0.5 rounded-md border border-border bg-surface-raised p-1 shadow-float transition-opacity duration-150 data-[hidden=true]:pointer-events-none data-[hidden=true]:opacity-0"
    >
      {color && (
        <label className={cn(btn, "relative")} title="Colour">
          <span className="size-4 rounded-full ring-1 ring-fg/25" style={{ background: color }} />
          <input
            type="color"
            aria-label="Colour"
            value={color.slice(0, 7)}
            onChange={(e) => setColor(e.target.value)}
            className="absolute inset-0 opacity-0"
          />
        </label>
      )}
      {n?.type === "text" && (
        <>
          <select
            aria-label="Font"
            value={n.runs[0]!.font}
            onChange={(e) => {
              const f = Object.values(FONTS).find((x) => x.family === e.target.value)!;
              vp.apply("Font", [
                {
                  op: "update",
                  id: n.id,
                  props: { runs: n.runs.map((r) => ({ ...r, font: f.family, weight: f.weight })) },
                },
              ]);
            }}
            className="h-7 max-w-36 rounded-sm bg-transparent px-1.5 text-xs hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
            style={{ fontFamily: `"${n.runs[0]!.font}"` }}
          >
            {Object.values(FONTS).map((f) => (
              <option key={f.family} value={f.family}>
                {f.family}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label="Smaller text"
            className={btn}
            onClick={() => setSize(size / 1.15)}
          >
            <Minus {...ic} />
          </button>
          <span className="w-8 text-center text-xs tabular-nums">{Math.round(size)}</span>
          <button
            type="button"
            aria-label="Larger text"
            className={btn}
            onClick={() => setSize(size * 1.15)}
          >
            <Plus {...ic} />
          </button>
        </>
      )}
      {(color || n?.type === "text") && <span className="mx-0.5 h-5 w-px bg-border" />}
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
      <Tooltip label="Bring forward" keys="Mod ]">
        <button
          type="button"
          aria-label="Bring forward"
          className={btn}
          onClick={() => reorder(vp, engine, "forward")}
        >
          <ArrowUpToLine {...ic} />
        </button>
      </Tooltip>
      <Tooltip label="Send backward" keys="Mod [">
        <button
          type="button"
          aria-label="Send backward"
          className={btn}
          onClick={() => reorder(vp, engine, "backward")}
        >
          <ArrowDownToLine {...ic} />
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
    </div>
  );
}
