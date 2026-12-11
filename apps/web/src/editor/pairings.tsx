"use client";

import type { Engine } from "@arture/engine";
import { applyPairing, PAIRINGS, type Pairing, scriptOf } from "@arture/templates";
import { Popover, PopoverContent, PopoverTrigger } from "@arture/ui";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { ensureFont } from "@/lib/font-catalogue";
import { SCRIPTS } from "@/lib/indic-fonts";
import { measureContext } from "./design-check";
import type { Viewport } from "./viewport";

const faces = (p: Pairing) => [p.display, p.text, ...(p.latin ? [p.latin] : [])];

// pairings for latin and for the scripts on this page; previews load when the list opens
export function Pairings({ engine, pageId, vp }: { engine: Engine; pageId: string; vp: Viewport }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<readonly Pairing[]>([]);
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) return;
        // the page's scripts as they are when the list opens
        const scripts = new Set(
          engine.store.descendants(pageId).flatMap((id) => {
            const n = engine.store.get(id);
            return n?.type === "text" ? n.runs.map((r) => scriptOf(r.text)) : [];
          }),
        );
        const next = PAIRINGS.filter((p) => p.script === "latin" || scripts.has(p.script));
        setList(next);
        for (const p of next) void ensureFont(p.display.family);
      }}
    >
      <PopoverTrigger className="flex h-7 w-full items-center justify-between rounded-sm border border-border-strong px-2 text-xs hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring">
        Font pairings
        <ChevronDown size={12} strokeWidth={1.5} className="text-fg-muted" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-1">
        <ul className="max-h-80 overflow-y-auto">
          {list.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-label={`Fonts: ${p.name}`}
                onClick={async () => {
                  await Promise.all(faces(p).map((f) => ensureFont(f.family)));
                  vp.apply(
                    `Fonts: ${p.name}`,
                    applyPairing(engine.store, pageId, p, measureContext()),
                  );
                  setOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-sm px-2 py-1.5 text-left hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
              >
                <span
                  aria-hidden
                  className="w-14 shrink-0 truncate text-lg leading-tight"
                  style={{ fontFamily: `"${p.display.family}"`, fontWeight: p.display.weight }}
                >
                  {p.script === "latin" ? "Aa" : SCRIPTS[p.script].sample.slice(0, 3)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs">{p.name}</span>
                  <span className="block truncate text-[11px] text-fg-muted">
                    {p.display.family} · {p.text.family}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
