"use client";

import type { Engine } from "@arture/engine";
import { PALETTES, restyle } from "@arture/templates";
import type { Viewport } from "./viewport";

// one click recolours the page by role and keeps text readable; one undo step
export function Palettes({ engine, pageId, vp }: { engine: Engine; pageId: string; vp: Viewport }) {
  return (
    <div className="grid grid-cols-6 gap-1.5">
      {PALETTES.map((p) => (
        <button
          key={p.id}
          type="button"
          title={p.name}
          aria-label={`Colours: ${p.name}`}
          onClick={() => vp.apply(`Colours: ${p.name}`, restyle(engine.store, pageId, p))}
          className="flex h-7 overflow-hidden rounded-sm border border-border hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring active:scale-95"
        >
          {(["bg", "surface", "accent", "ink"] as const).map((role) => (
            <span key={role} className="flex-1" style={{ background: p[role] }} />
          ))}
        </button>
      ))}
    </div>
  );
}
