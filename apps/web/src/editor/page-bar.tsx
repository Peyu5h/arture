"use client";

import type { Engine } from "@arture/engine";
import { Tooltip } from "@arture/ui";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  FilePlus2,
  type LucideIcon,
  Plus,
  Trash2,
} from "lucide-react";
import { useEffect, useRef } from "react";
import type { UiState, Viewport } from "./viewport";

const btn =
  "grid size-7 place-items-center rounded-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active disabled:pointer-events-none disabled:opacity-40";

// page actions ride above the top right corner of the page you are editing (stacked designs)
export function PageBar({ engine, vp, ui }: { engine: Engine; vp: Viewport; ui: UiState }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      vp.onPaint(() => {
        const el = ref.current;
        const r = vp.screenBox(vp.pageId);
        if (!el || !r) return;
        const host = el.parentElement!.getBoundingClientRect();
        const x = Math.min(
          Math.max(8, r.x + r.w - el.offsetWidth),
          host.width - el.offsetWidth - 8,
        );
        const y = r.y - el.offsetHeight - 6;
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        el.dataset.hidden = y < -el.offsetHeight || y > host.height ? "true" : "false";
      }),
    [vp],
  );
  const pages = engine.store.pages();
  const i = pages.findIndex((p) => p.id === ui.page);
  const page = pages[i];
  if (!page) return null;
  const move = (to: number) => {
    const other = pages[to];
    if (!other) return;
    vp.apply("Move page", [
      { op: "reorder", id: page.id, to: to < i ? { before: other.id } : { after: other.id } },
    ]);
    vp.setPage(page.id);
  };
  const actions: [string, LucideIcon, () => void, boolean?][] = [
    ["Move page up", ChevronUp, () => move(i - 1), i === 0],
    ["Move page down", ChevronDown, () => move(i + 1), i === pages.length - 1],
    [
      "Duplicate page",
      Copy,
      () => {
        const id = engine.duplicatePage(page.id);
        if (id) vp.setPage(id);
      },
    ],
    [
      "Delete page",
      Trash2,
      () => {
        const next = pages[i + 1] ?? pages[i - 1];
        if (next && engine.removePage(page.id)) vp.setPage(next.id);
      },
      pages.length < 2,
    ],
    [
      "Add page after",
      FilePlus2,
      () => vp.setPage(engine.addPage(page.w, page.h, "#ffffff", page.id)),
    ],
  ];
  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label={`Page ${i + 1}`}
      className="absolute top-0 left-0 z-0 flex items-center gap-0.5 data-[hidden=true]:invisible"
    >
      {actions.map(([label, Icon, run, off]) => (
        <Tooltip key={label} label={label}>
          <button type="button" aria-label={label} disabled={off} onClick={run} className={btn}>
            <Icon size={15} strokeWidth={1.5} absoluteStrokeWidth />
          </button>
        </Tooltip>
      ))}
    </div>
  );
}

// a real button under the last page, scrolling with the stack like the page bar
export function AddPage({ vp }: { vp: Viewport }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => vp.scrollFrom(ref.current!), [vp]);
  useEffect(
    () =>
      vp.onPaint(() => {
        const el = ref.current;
        if (!el) return;
        const r = vp.addBox();
        const host = el.parentElement!.getBoundingClientRect();
        el.style.transform = `translate(${Math.round(r.x)}px, ${Math.round(r.y)}px)`;
        el.style.width = `${Math.round(Math.max(160, r.w))}px`;
        el.dataset.hidden = r.y > host.height || r.y < -el.offsetHeight ? "true" : "false";
      }),
    [vp],
  );
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => vp.addPage()}
      className="absolute top-0 left-0 z-0 flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-surface font-medium text-fg-muted text-xs transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active data-[hidden=true]:invisible"
    >
      <Plus size={14} strokeWidth={1.5} aria-hidden />
      Add page
    </button>
  );
}
