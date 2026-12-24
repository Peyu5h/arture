import { cn, Menu, MenuTrigger } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { GripVertical, Plus } from "lucide-react";
import { type DragEvent, useEffect, useRef, useState } from "react";
import { isItem, moveBlock } from "../edit/block-ops";
import { typeSlash } from "../edit/slash";
import { firstLine, type Spot, spotAt, spotOf } from "../edit/spots";
import { BlockActions } from "./block-actions";
import { chip, ic, within } from "./use-editor";

type At = { pos: number; x: number; y: number };

// the pair of buttons left of a block: they follow the pointer from block to block and keep still
// while it moves inside one
export function BlockHandle({
  editor,
  root,
  menu,
  onMenu,
}: {
  editor: Editor;
  root: HTMLElement;
  menu: boolean;
  onMenu: (open: boolean) => void;
}) {
  const [at, setAt] = useState<At | null>(null);
  const [line, setLine] = useState<{ x: number; y: number; w: number; to: number } | null>(null);
  const drag = useRef<Spot | null>(null);
  const still = useRef(false);
  still.current = menu;

  useEffect(() => {
    const { view } = editor;
    const place = (spot: Spot | null): At | null => {
      if (!spot) return null;
      const left = spot.dom.getBoundingClientRect().left;
      return { pos: spot.pos, ...within(root, { left, top: firstLine(spot.dom) }) };
    };
    const move = (e: PointerEvent) => {
      if (still.current || drag.current || e.buttons || e.pointerType !== "mouse") return;
      const next = place(spotAt(view, e.clientY));
      setAt((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    const hide = () => !still.current && !drag.current && setAt(null);
    // typing moves blocks around under a pointer that is not looking at them
    const typed = ({ transaction }: { transaction: { docChanged: boolean } }) =>
      transaction.docChanged && hide();
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", hide);
    editor.on("transaction", typed);
    return () => {
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", hide);
      editor.off("transaction", typed);
    };
  }, [editor, root]);

  // opened from the keyboard, the menu belongs to the block with the caret
  useEffect(() => {
    if (!menu || at) return;
    const { $from } = editor.state.selection;
    const spot = spotOf(editor.view, $from.depth ? $from.before(1) : $from.pos);
    if (!spot) return;
    const { left } = spot.dom.getBoundingClientRect();
    setAt({ pos: spot.pos, ...within(root, { left, top: firstLine(spot.dom) }) });
  }, [menu, at, editor, root]);

  useEffect(() => {
    const over = (e: globalThis.DragEvent) => {
      const from = drag.current;
      if (!from) return;
      e.preventDefault();
      e.stopPropagation();
      const spot = spotAt(editor.view, e.clientY, isItem(from.node));
      if (!spot) return;
      const box = spot.dom.getBoundingClientRect();
      const after = e.clientY > box.top + box.height / 2;
      const { x, y } = within(root, { left: box.left, top: after ? box.bottom + 4 : box.top - 6 });
      setLine({ x, y, w: box.width, to: spot.pos + (after ? spot.node.nodeSize : 0) });
    };
    const drop = (e: globalThis.DragEvent) => {
      if (!drag.current) return;
      e.preventDefault();
      e.stopPropagation();
      setLine((l) => {
        const from = drag.current;
        if (l && from) queueMicrotask(() => moveBlock(editor, from.pos, l.to));
        return null;
      });
    };
    root.addEventListener("dragover", over, true);
    root.addEventListener("drop", drop, true);
    return () => {
      root.removeEventListener("dragover", over, true);
      root.removeEventListener("drop", drop, true);
    };
  }, [editor, root]);

  if (!at) return null;
  const select = () => editor.commands.setNodeSelection(at.pos);
  const start = (e: DragEvent) => {
    const spot = spotOf(editor.view, at.pos);
    if (!spot) return;
    drag.current = spot;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", spot.node.textContent);
    e.dataTransfer.setDragImage(spot.dom, 0, 12);
    spot.dom.style.opacity = "0.4";
  };
  const end = () => {
    if (drag.current) drag.current.dom.style.opacity = "";
    drag.current = null;
    setLine(null);
    setAt(null);
  };
  const add = () => {
    const node = editor.state.doc.nodeAt(at.pos);
    if (!node) return;
    const { state } = editor;
    // an empty line is used as it is; anywhere else a new one opens below
    const own = node.type.name === "paragraph" && !node.content.size;
    const gap = at.pos + node.nodeSize;
    const line = isItem(node)
      ? node.type.create(null, state.schema.nodes.paragraph!.create())
      : state.schema.nodes.paragraph!.create();
    if (!own) editor.view.dispatch(state.tr.insert(gap, line));
    const caret = own ? at.pos + 1 : gap + (isItem(node) ? 2 : 1);
    editor.view.dispatch(typeSlash(editor.state, caret, caret));
    editor.view.focus();
  };
  const item = editor.state.doc.nodeAt(at.pos);
  const shift = item?.type.name === "listItem" ? 78 : 56;
  return (
    <>
      <div
        className={cn("absolute z-(--z-panel) flex max-md:hidden", line && "opacity-0")}
        style={{ left: at.x - shift, top: at.y - 14 }}
      >
        <button type="button" aria-label="Add a block below" onClick={add} className={chip}>
          <Plus {...ic} />
        </button>
        <button
          type="button"
          draggable
          aria-label="Move or change this block"
          aria-haspopup="menu"
          aria-expanded={menu}
          title="Drag to move, click for more"
          onDragStart={start}
          onDragEnd={end}
          onClick={() => {
            select();
            onMenu(true);
          }}
          className={cn(chip, "w-6 cursor-grab active:cursor-grabbing")}
        >
          <GripVertical {...ic} />
        </button>
      </div>
      <Menu open={menu} onOpenChange={onMenu} modal={false}>
        <MenuTrigger asChild>
          <span
            aria-hidden
            tabIndex={-1}
            className="pointer-events-none absolute size-px"
            style={{ left: Math.max(8, at.x - 28), top: at.y + 14 }}
          />
        </MenuTrigger>
        {menu && <BlockActions editor={editor} align="start" side="bottom" />}
      </Menu>
      {line && (
        <div
          aria-hidden
          className="pointer-events-none absolute z-(--z-panel) h-0.5 bg-ring"
          style={{ left: line.x, top: line.y, width: line.w }}
        />
      )}
    </>
  );
}
