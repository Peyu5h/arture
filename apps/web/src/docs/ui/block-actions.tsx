import { cn, MenuContent, MenuItem, MenuLabel, MenuSeparator } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react";
import type { ComponentProps } from "react";
import { keyLabel } from "@/editor/key-label";
import { currentBlock, duplicateBlock, removeBlock, shiftBlock } from "../edit/block-ops";
import { blockAt, TURN, turnInto } from "../edit/blocks";
import { COLUMN, ROW } from "../edit/table";

const i = { strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const FIXED = new Set(["table", "picture", "design", "horizontalRule"]);

// everything that can happen to the block that is selected
export default function BlockActions({
  editor,
  ...props
}: { editor: Editor } & ComponentProps<typeof MenuContent>) {
  const pos = currentBlock(editor.state);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  if (!node || pos === null) return null;
  const now = blockAt(editor);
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
