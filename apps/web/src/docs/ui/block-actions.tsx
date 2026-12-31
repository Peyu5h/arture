import { cn, MenuContent, MenuItem, MenuLabel, MenuSeparator } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { ArrowDown, ArrowUp, Columns2, Copy, SquareSplitHorizontal, Trash2 } from "lucide-react";
import type { ComponentProps } from "react";
import { keyLabel } from "@/editor/key-label";
import { TURN } from "../edit/block-list";
import { currentBlock, duplicateBlock, removeBlock, shiftBlock } from "../edit/block-ops";
import { blockAt, turnInto } from "../edit/blocks";
import { COLUMN, ROW } from "../edit/table";
import { addColumn, columnsAt, dropColumn } from "../nodes/columns";

const i = { strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const FIXED = new Set([
  "table",
  "picture",
  "design",
  "horizontalRule",
  "columns",
  "contents",
  "equation",
]);

// everything that can happen to the block that is selected
export default function BlockActions({
  editor,
  ...props
}: { editor: Editor } & ComponentProps<typeof MenuContent>) {
  const pos = currentBlock(editor.state);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  if (!node || pos === null) return null;
  const now = blockAt(editor);
  const columns = columnsAt(editor);
  // no keys to press on a phone
  const keys = matchMedia("(pointer: fine)").matches ? keyLabel : () => undefined;
  return (
    <MenuContent
      className="w-60"
      onCloseAutoFocus={(e) => {
        e.preventDefault();
        editor.view.focus();
      }}
      {...props}
    >
      {!FIXED.has(node.type.name) && (
        <>
          <MenuLabel>Turn into</MenuLabel>
          <div className="grid grid-cols-5 gap-0.5 px-1 pb-1">
            {TURN.map((b) => (
              <MenuItem
                key={b.id}
                aria-label={b.label}
                title={b.label}
                onSelect={() => turnInto(editor, b.id)}
                className={cn(
                  "h-9 justify-center px-0 [&_svg]:size-4",
                  b.id === now && "bg-surface-selected [&_svg]:text-fg",
                )}
              >
                <b.Icon {...i} />
              </MenuItem>
            ))}
          </div>
          <MenuSeparator />
        </>
      )}
      {editor.can().addRowAfter() && (
        <>
          {[...ROW, ...COLUMN].map((t) => (
            <MenuItem
              key={t.label}
              variant={t.danger ? "danger" : "default"}
              onSelect={() => t.run(editor.chain().focus()).run()}
            >
              <t.Icon {...i} /> {t.label}
            </MenuItem>
          ))}
          <MenuSeparator />
        </>
      )}
      {columns && (
        <>
          {!columns.full && (
            <MenuItem onSelect={() => addColumn(editor)}>
              <Columns2 {...i} /> Add a column
            </MenuItem>
          )}
          <MenuItem onSelect={() => dropColumn(editor)}>
            <SquareSplitHorizontal {...i} /> Remove this column
          </MenuItem>
          <MenuSeparator />
        </>
      )}
      <MenuItem shortcut={keys("Mod Shift ↑")} onSelect={() => shiftBlock(editor, -1)}>
        <ArrowUp {...i} /> Move up
      </MenuItem>
      <MenuItem shortcut={keys("Mod Shift ↓")} onSelect={() => shiftBlock(editor, 1)}>
        <ArrowDown {...i} /> Move down
      </MenuItem>
      <MenuItem shortcut={keys("Mod D")} onSelect={() => duplicateBlock(editor, pos)}>
        <Copy {...i} /> Duplicate
      </MenuItem>
      <MenuSeparator />
      <MenuItem variant="danger" shortcut={keys("Del")} onSelect={() => removeBlock(editor, pos)}>
        <Trash2 {...i} /> Delete
      </MenuItem>
    </MenuContent>
  );
}
