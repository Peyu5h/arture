"use client";

import type { Engine } from "@arture/engine";
import { cn, Menu, MenuContent, MenuItem, MenuTrigger, Tooltip } from "@arture/ui";
import { Copy, Ellipsis, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { images } from "@/lib/images";
import { drawThumbnail } from "./thumbnail";
import type { UiState, Viewport } from "./viewport";

const DRAG = "application/x-arture-page";
const ic = { size: 14, strokeWidth: 1.25, absoluteStrokeWidth: true } as const;
const act =
  "grid size-6 place-items-center rounded-xs bg-surface text-fg-muted shadow-[0_0_0_1px_var(--border)] transition-colors hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40";

export function Pages({ engine, vp, ui }: { engine: Engine; vp: Viewport; ui: UiState }) {
  const pages = engine.store.pages();
  const current = engine.store.get(ui.page);
  const [over, setOver] = useState<string | null>(null);
  const drop = (from: string, to: string) => {
    const a = pages.findIndex((p) => p.id === from);
    const b = pages.findIndex((p) => p.id === to);
    if (a < 0 || b < 0 || a === b) return;
    vp.apply("Move page", [
      { op: "reorder", id: from, to: a < b ? { after: to } : { before: to } },
    ]);
  };

  const add = () => {
    if (!current) return;
    vp.setPage(engine.addPage(current.w, current.h, "#ffffff", current.id));
  };

  return (
    <nav
      aria-label="Pages"
      className="flex h-[72px] shrink-0 items-center gap-3 overflow-x-auto border-border border-t bg-surface px-3"
    >
      <ol className="flex shrink-0 items-center gap-3">
        {pages.map((p, i) => (
          <li
            key={p.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(DRAG, p.id);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes(DRAG)) return;
              e.preventDefault();
              setOver(p.id);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              setOver(null);
              drop(e.dataTransfer.getData(DRAG), p.id);
            }}
            className={cn(
              "group relative shrink-0 rounded-xs",
              over === p.id && "outline-1 outline-selection outline-offset-4",
            )}
          >
            <button
              type="button"
              aria-label={`Page ${i + 1}`}
              aria-current={p.id === ui.page ? "page" : undefined}
              onClick={() => vp.setPage(p.id)}
              className={cn(
                "grid h-12 place-items-center rounded-xs bg-canvas p-1 outline-none transition-shadow focus-visible:ring-1 focus-visible:ring-ring",
                p.id === ui.page
                  ? "shadow-[0_0_0_2px_var(--selection)]"
                  : "shadow-[0_0_0_1px_var(--border)] hover:shadow-[0_0_0_1px_var(--fg-subtle)]",
              )}
            >
              <Thumb engine={engine} id={p.id} version={ui.version} />
            </button>
            <span className="pointer-events-none absolute bottom-0.5 left-1 rounded-xs bg-surface/90 px-1 text-[10px] text-fg-muted tabular-nums">
              {i + 1}
            </span>
            <Menu>
              <MenuTrigger
                aria-label={`Page ${i + 1} actions`}
                className={cn(
                  act,
                  "absolute top-0.5 right-0.5 size-5 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100",
                  p.id === ui.page && "pointer-coarse:opacity-100",
                )}
              >
                <Ellipsis {...ic} />
              </MenuTrigger>
              <MenuContent align="start" side="top">
                <MenuItem
                  onSelect={() => {
                    const id = engine.duplicatePage(p.id);
                    if (id) vp.setPage(id);
                  }}
                >
                  <Copy {...ic} />
                  Duplicate page
                </MenuItem>
                <MenuItem
                  variant="danger"
                  disabled={pages.length < 2}
                  onSelect={() => {
                    const next = pages[i + 1] ?? pages[i - 1];
                    if (engine.removePage(p.id) && next && p.id === ui.page) vp.setPage(next.id);
                  }}
                >
                  <Trash2 {...ic} />
                  Delete page
                </MenuItem>
              </MenuContent>
            </Menu>
          </li>
        ))}
      </ol>
      <Tooltip label="Add page">
        <button
          type="button"
          aria-label="Add page"
          onClick={add}
          className="grid h-12 w-10 shrink-0 place-items-center rounded-xs text-fg-muted shadow-[0_0_0_1px_var(--border)] transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring active:bg-surface-active"
        >
          <Plus {...ic} />
        </button>
      </Tooltip>
    </nav>
  );
}

// draws straight to its canvas, a beat after the last edit
function Thumb({ engine, id, version }: { engine: Engine; id: string; version: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const draw = () => ref.current && drawThumbnail(engine, id, ref.current, 80);
    const t = setTimeout(draw, version ? 250 : 0);
    const off = images.onLoad(draw);
    return () => {
      clearTimeout(t);
      off();
    };
  }, [engine, id, version]);
  return <canvas ref={ref} className="max-h-10 max-w-16" />;
}
