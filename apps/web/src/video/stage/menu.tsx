import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@arture/ui";
import type { VisualClip } from "@arture/video";
import { Layers, PencilLine } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { choose, typeInto } from "../choose";
import type { Ctx } from "../commands";
import { MenuItems } from "../menu-items";
import { nameOf } from "../timeline/clip";

const CLIP = [
  "?crop",
  "?fit",
  "?fill",
  "?flip-x",
  "?flip-y",
  "?turn",
  "?backdrop",
  "-",
  "copy",
  "?paste-settings",
  "duplicate",
  "?replace",
  "?freeze",
  "?detach",
  "-",
  "?group",
  "?ungroup",
  "delete",
];
const EMPTY = ["paste", "select-all"];

// what can be done with what was pressed, and the way to what lies under it
export function StageMenu({
  ctx,
  under,
  children,
}: {
  ctx: Ctx;
  under: (e: { clientX: number; clientY: number }) => VisualClip[];
  children: ReactNode;
}) {
  const [at, setAt] = useState<VisualClip[]>([]);
  const type = useRef("");
  const { session } = ctx;
  const { tl } = session;
  const clip = tl.selected.length === 1 ? tl.store.clip(tl.selected[0]!) : undefined;
  return (
    <ContextMenu>
      <ContextMenuTrigger
        asChild
        onContextMenuCapture={(e) => {
          const all = under(e);
          setAt(all);
          if (!all[0]) tl.select([]);
          else if (!all.some((c) => tl.selected.includes(c.id))) choose(session, all[0].id);
        }}
      >
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent
        aria-label="Picture actions"
        className="min-w-56"
        // the field opens only now: it is done as soon as something else takes the focus
        onCloseAutoFocus={(e) => {
          if (!type.current) return;
          e.preventDefault();
          typeInto(session, type.current);
          type.current = "";
        }}
      >
        {at.length > 1 && (
          <>
            {at.map((c) => (
              <ContextMenuItem
                key={c.id}
                disabled={clip?.id === c.id}
                onSelect={() => choose(session, c.id)}
              >
                <Layers strokeWidth={1.5} absoluteStrokeWidth />
                <span className="max-w-48 truncate">
                  {nameOf(c, "asset" in c ? tl.store.asset(c.asset) : undefined)}
                </span>
              </ContextMenuItem>
            ))}
            <ContextMenuSeparator />
          </>
        )}
        {clip?.type === "text" && at.length > 0 && (
          <ContextMenuItem
            onSelect={() => {
              type.current = clip.id;
            }}
          >
            <PencilLine strokeWidth={1.5} absoluteStrokeWidth />
            Edit the text
          </ContextMenuItem>
        )}
        <MenuItems ctx={ctx} ids={at.length ? CLIP : EMPTY} />
      </ContextMenuContent>
    </ContextMenu>
  );
}
