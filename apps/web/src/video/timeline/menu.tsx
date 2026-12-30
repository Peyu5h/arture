import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@arture/ui";
import { clipAt } from "@arture/video";
import { type ReactNode, useRef, useState } from "react";
import type { Ctx } from "../commands";
import { MenuItems } from "../menu-items";

const CLIP = [
  "split",
  "trim-start",
  "trim-end",
  "?transition",
  "?freeze",
  "?reverse",
  "?detach",
  "?replace",
  "-",
  "cut",
  "copy",
  "?paste-settings",
  "duplicate",
  "-",
  "?group",
  "?ungroup",
  "?delete-gap",
  "delete",
];
const EMPTY = [
  "paste",
  "select-all",
  "marker",
  "-",
  "range-start",
  "range-end",
  "?range-clear",
  "-",
  "snap",
  "zoom-fit",
];

export function TimelineMenu({ ctx, children }: { ctx: Ctx; children: ReactNode }) {
  const [on, setOn] = useState<"clip" | "gap" | "empty">("empty");
  const gap = useRef({ trackId: "", at: 0 });
  const { session, view } = ctx;

  const aim = (e: React.MouseEvent) => {
    const el = e.target as HTMLElement;
    if (el.closest("[data-clip]")) return setOn("clip");
    const trackId = el.closest<HTMLElement>("[data-track]")?.dataset.track ?? "";
    const at = Math.floor(view.frameAt(e.clientX));
    const clips = session.tl.store.clips(trackId);
    gap.current = { trackId, at };
    const next = clips.find((c) => c.start > at);
    // the silence between two captions is meant to be there
    setOn(next && next.type !== "caption" && !clipAt(clips, at) ? "gap" : "empty");
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild onContextMenuCapture={aim}>
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent aria-label="Timeline actions" className="min-w-60">
        {on === "gap" && (
          <>
            <ContextMenuItem
              onSelect={() => session.apply("Close gap", [{ op: "close_gap", ...gap.current }])}
            >
              Close this gap
            </ContextMenuItem>
            <ContextMenuSeparator />
          </>
        )}
        <MenuItems ctx={ctx} ids={on === "clip" ? CLIP : EMPTY} />
      </ContextMenuContent>
    </ContextMenu>
  );
}
