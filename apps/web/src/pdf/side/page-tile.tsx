import { cn } from "@arture/ui";
import type { KeyboardEvent, MouseEvent } from "react";
import type { PageNode, PdfSession } from "../session";
import { Thumb } from "./thumb";

// a page in the list, which can be dragged to another place there
type Props = {
  s: PdfSession;
  page: PageNode;
  n: number;
  open: boolean;
  on: boolean;
  line: "before" | "after" | null;
  onChoose: (e: MouseEvent) => void;
  onMenu: () => void;
  onKeys: (e: KeyboardEvent) => void;
  onDrag: () => void;
  onOver: (after: boolean) => void;
  onDrop: () => void;
};
const DRAG = "application/x-arture-pages";

export function Tile({
  s,
  page,
  n,
  open,
  on,
  line,
  onChoose,
  onMenu,
  onKeys,
  onDrag,
  onOver,
  onDrop,
}: Props) {
  return (
    <li className="relative">
      {line && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-2 w-0.5 bg-accent",
            line === "before" ? "-left-px" : "-right-px",
          )}
        />
      )}
      <button
        type="button"
        data-page={page.id}
        aria-label={`Page ${n}`}
        aria-current={open ? "page" : undefined}
        aria-pressed={on}
        draggable
        onClick={onChoose}
        onContextMenu={onMenu}
        onKeyDown={onKeys}
        onDragStart={(e) => {
          onDrag();
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData(DRAG, page.id);
        }}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes(DRAG)) return;
          e.preventDefault();
          const r = e.currentTarget.getBoundingClientRect();
          onOver(e.clientX > r.left + r.width / 2);
        }}
        onDrop={(e) => {
          if (!e.dataTransfer.types.includes(DRAG)) return;
          e.preventDefault();
          e.stopPropagation();
          onDrop();
        }}
        className={cn(
          "flex size-full flex-col items-center justify-end gap-1.5 rounded-sm px-2 pt-3 pb-2 text-fg-muted text-xs tabular-nums hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
          on && "bg-surface-active text-fg",
          open && "font-medium text-fg",
        )}
      >
        <span className={cn("ring-1 ring-border", open && "ring-2 ring-fg")}>
          <Thumb s={s} page={page} />
        </span>
        {n}
      </button>
    </li>
  );
}
