"use client";

import { Tooltip } from "@arture/ui";
import { LayoutGrid, Plus } from "lucide-react";
import type { Viewport } from "../viewport";
import { addSlide } from "./ops";
import { SlideItem } from "./slide-item";
import { useSlides } from "./use-slides";

const ic = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;
const act =
  "grid shrink-0 place-items-center rounded-xs text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active";

export function Strip({ vp, page, onAll }: { vp: Viewport; page: string; onAll: () => void }) {
  const set = useSlides(vp, page);
  return (
    <nav
      aria-label="Slides"
      className="flex h-[72px] shrink-0 items-center border-border border-t bg-surface"
    >
      <Tooltip label="All slides" side="top">
        <button
          type="button"
          aria-label="All slides"
          onClick={onAll}
          className={`${act} mx-2 size-8`}
        >
          <LayoutGrid {...ic} />
        </button>
      </Tooltip>
      <span aria-hidden className="h-12 w-px shrink-0 bg-border" />
      <div className="flex h-full min-w-0 flex-1 items-center gap-3 overflow-x-auto px-3">
        <ol ref={set.box} onKeyDown={set.onKeyDown} className="flex shrink-0 items-center gap-3">
          {set.slides.map((s, i) => (
            <SlideItem key={s.id} vp={vp} set={set} slide={s} n={i + 1} />
          ))}
        </ol>
        <Tooltip label="Add slide" side="top">
          <button
            type="button"
            aria-label="Add slide"
            onClick={() => addSlide(vp, page)}
            className={`${act} h-12 w-10 shadow-[0_0_0_1px_var(--border)]`}
          >
            <Plus {...ic} />
          </button>
        </Tooltip>
      </div>
    </nav>
  );
}
