import { cn, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { Ellipsis, EllipsisVertical } from "lucide-react";
import { useEffect, useState } from "react";
import { COLUMN, ROW, WHOLE } from "../edit/table";
import { useEditorValue, within } from "./use-editor";

// where the cell with the caret is, for the two grips on its edges
function cellAt(editor: Editor, root: HTMLElement) {
  if (!editor.isActive("table") || !editor.isFocused) return null;
  const at = editor.view.domAtPos(editor.state.selection.from).node;
  const cell = (at instanceof Element ? at : at.parentElement)?.closest("td, th");
  const wrap = cell?.closest(".tableWrapper");
  if (!cell || !wrap) return null;
  const c = cell.getBoundingClientRect();
  const w = wrap.getBoundingClientRect();
  const middle = Math.max(w.left + 14, Math.min(w.right - 14, c.left + c.width / 2));
  const top = within(root, { left: middle, top: w.top });
  const side = within(root, { left: w.left, top: c.top + c.height / 2 });
  return { column: top, row: side };
}

export function TableTools({ editor, root }: { editor: Editor; root: HTMLElement }) {
  const [open, setOpen] = useState<"column" | "row" | null>(null);
  const [, draw] = useState(0);
  const now = useEditorValue(editor, (e) => cellAt(e, root));
  const [kept, setKept] = useState(now);
  useEffect(() => {
    // the grips stay where they are while their own menu has the focus
    if (!open) setKept(now);
  }, [now, open]);
  useEffect(() => {
    const again = () => draw((n) => n + 1);
    root.addEventListener("scroll", again, true);
    window.addEventListener("resize", again);
    return () => {
      root.removeEventListener("scroll", again, true);
      window.removeEventListener("resize", again);
    };
  }, [root]);
  const at = open ? kept : now;
  if (!at) return null;
  return (["column", "row"] as const).map((kind) => (
    <Menu
      key={kind}
      modal={false}
      open={open === kind}
      onOpenChange={(o) => setOpen(o ? kind : null)}
    >
      <MenuTrigger
        aria-label={kind === "column" ? "Change this column" : "Change this row"}
        onMouseDown={(e) => e.preventDefault()}
        style={{ left: at[kind].x, top: at[kind].y }}
        className={cn(
          "absolute z-(--z-panel) grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-sm border border-border-strong bg-surface-raised text-fg-muted hover:border-border-control hover:text-fg focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:border-ring data-[state=open]:text-fg",
          kind === "column" ? "h-4 w-7" : "h-7 w-4",
        )}
      >
        {kind === "column" ? (
          <Ellipsis size={14} strokeWidth={1.5} aria-hidden />
        ) : (
          <EllipsisVertical size={14} strokeWidth={1.5} aria-hidden />
        )}
      </MenuTrigger>
      <MenuContent
        align="start"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          editor.view.focus();
        }}
      >
        {[...(kind === "column" ? COLUMN : ROW), WHOLE].map((m) => (
          <span key={m.label} className="contents">
            {m === WHOLE && <MenuSeparator />}
            <MenuItem
              variant={m.danger ? "danger" : "default"}
              onSelect={() => m.run(editor.chain().focus()).run()}
            >
              <m.Icon strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
              {m.label}
            </MenuItem>
          </span>
        ))}
      </MenuContent>
    </Menu>
  ));
}
