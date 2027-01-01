import { Minus, Plus } from "lucide-react";
import { iconBtn } from "@/editor/toolbar";
import type { ResumeSession } from "../session";

const STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2];
export const zoomBy = (s: ResumeSession, by: 1 | -1) => {
  const next = by > 0 ? STEPS.find((z) => z > s.zoom) : STEPS.findLast((z) => z < s.zoom);
  if (next) s.set("zoom", next);
};

export function ZoomBar({ s, pages, tight }: { s: ResumeSession; pages: number; tight: number }) {
  const over = s.cv.value.look.onePage && pages > 1;
  const said = over
    ? "Too much for one page"
    : tight > 0.6
      ? "1 page, rather tight"
      : `${pages} ${pages === 1 ? "page" : "pages"}`;
  return (
    <div className="absolute right-3 bottom-3 flex h-8 items-center gap-0.5 rounded-md border border-border bg-surface px-1 text-xs">
      <span role="status" className="px-2 text-fg-muted tabular-nums">
        {said}
      </span>
      <button type="button" aria-label="Smaller" className={iconBtn} onClick={() => zoomBy(s, -1)}>
        <Minus size={14} strokeWidth={1.5} aria-hidden />
      </button>
      <button
        type="button"
        aria-label={`${Math.round(s.zoom * 100)}%, back to the width of the window`}
        onClick={() => s.set("zoom", 1)}
        className="min-w-10 text-center tabular-nums max-md:hidden"
      >
        {Math.round(s.zoom * 100)}%
      </button>
      <button type="button" aria-label="Larger" className={iconBtn} onClick={() => zoomBy(s, 1)}>
        <Plus size={14} strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
}
