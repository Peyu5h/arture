"use client";

import type { Engine } from "@arture/engine";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Inspector, titleOf } from "./inspector";
import { Layers } from "./layers";
import type { UiState, Viewport } from "./viewport";

const SHARE = "arture:layers";
const [LEAST, MOST] = [15, 80];

// what is selected and how it is set, with the layers always below it
export function SettingsPanel({
  onClose,
  ...p
}: {
  engine: Engine;
  pageId: string;
  vp: Viewport;
  ui: UiState;
  onClose: () => void;
}) {
  const body = useRef<HTMLDivElement>(null);
  // how much of the panel the layers take, in percent, kept on this device
  const [share, setShare] = useState(40);
  useEffect(() => setShare(Number(localStorage.getItem(SHARE)) || 40), []);
  const give = (v: number) => {
    const next = Math.round(Math.min(MOST, Math.max(LEAST, v)));
    setShare(next);
    localStorage.setItem(SHARE, String(next));
  };
  return (
    <>
      <header className="flex h-10 shrink-0 items-center justify-between gap-2 border-border border-b pr-1.5 pl-3">
        <h2 className="truncate font-medium text-sm">{titleOf(p.engine, p.ui)}</h2>
        <button
          type="button"
          aria-label="Close settings"
          onClick={onClose}
          className="grid size-7 shrink-0 place-items-center rounded-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      </header>
      {/* on a phone all of it is one scroll */}
      <div ref={body} className="flex min-h-0 flex-1 flex-col max-md:block max-md:overflow-y-auto">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain max-md:overflow-visible">
          <Inspector {...p} />
        </div>
        {/* biome-ignore lint/a11y/useSemanticElements: a divider that is dragged is no hr */}
        <div
          role="separator"
          tabIndex={0}
          aria-label="Height of the layers"
          aria-orientation="horizontal"
          aria-valuemin={LEAST}
          aria-valuemax={MOST}
          aria-valuenow={share}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            const r = body.current?.getBoundingClientRect();
            if (r && e.currentTarget.hasPointerCapture(e.pointerId))
              give(((r.bottom - e.clientY) / r.height) * 100);
          }}
          onKeyDown={(e) => {
            const d = { ArrowUp: 5, ArrowDown: -5 }[e.key];
            if (!d) return;
            e.preventDefault();
            give(share + d);
          }}
          className="relative h-px shrink-0 cursor-row-resize touch-none bg-border transition-colors before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] hover:bg-border-control focus-visible:bg-ring focus-visible:outline-none active:bg-border-control max-md:hidden"
        />
        <div
          className="flex min-h-0 shrink-0 flex-col max-md:h-auto!"
          style={{ height: `${share}%` }}
        >
          <Layers {...p} />
        </div>
      </div>
    </>
  );
}
