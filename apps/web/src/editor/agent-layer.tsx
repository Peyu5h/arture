"use client";

import type { Engine } from "@arture/engine";
import { MousePointer2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { agentFocus } from "./ask/focus-store";
import type { Viewport } from "./viewport";

// dashed outlines on the layers the agent is editing, and a cursor chip under its latest edit
// (below, since the selection toolbar sits above)
export function AgentLayer({ vp, engine }: { vp: Viewport; engine: Engine }) {
  const boxes = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const draw = () => {
      const host = boxes.current;
      const c = chip.current;
      if (!host || !c) return;
      const { ids, working } = agentFocus.get();
      const page = vp.getState().page;
      const rects = ids.flatMap((id) =>
        engine.store.absolute(id).page?.id === page ? (vp.screenBox(id) ?? []) : [],
      );
      host.replaceChildren(
        ...rects.map((r) => {
          const d = document.createElement("div");
          d.className = "absolute border border-selection border-dashed";
          d.style.cssText = `left:${r.x - 2}px;top:${r.y - 2}px;width:${r.w + 4}px;height:${r.h + 4}px`;
          return d;
        }),
      );
      const last = rects.at(-1);
      c.dataset.hidden = String(!working || !last);
      if (last)
        c.style.transform = `translate(${Math.round(last.x)}px, ${Math.round(last.y + last.h + 6)}px)`;
    };
    const off = vp.onPaint(draw);
    const offFocus = agentFocus.subscribe(() => vp.invalidate());
    return () => {
      off();
      offFocus();
    };
  }, [vp, engine]);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div ref={boxes} data-testid="agent-outlines" />
      <div
        ref={chip}
        data-hidden="true"
        className="absolute top-0 left-0 flex h-5 items-center gap-1 rounded-sm bg-fg px-1.5 font-medium text-[11px] text-bg transition-transform duration-200 data-[hidden=true]:hidden motion-reduce:transition-none"
      >
        <MousePointer2 size={11} strokeWidth={1.5} className="text-selection" />
        Arture
      </div>
    </div>
  );
}
