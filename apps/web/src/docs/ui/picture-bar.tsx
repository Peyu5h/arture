import { cn, Input, Popover, PopoverContent, PopoverTrigger, Tooltip } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { RefreshCw, Trash2 } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { removeBlock } from "../edit/block-ops";
import { chip, ic, useEditorValue, within } from "./use-editor";

const SIZES = [
  { width: 50, label: "Half" },
  { width: 75, label: "Medium" },
  { width: 100, label: "Full" },
];

type Chosen = { pos: number; type: string; width: number; alt: string };

const chosen = (e: Editor): Chosen | null => {
  const { selection: s } = e.state;
  if (!(s instanceof NodeSelection) || !["picture", "design"].includes(s.node.type.name))
    return null;
  const { width, alt = "" } = s.node.attrs;
  return { pos: s.from, type: s.node.type.name, width, alt };
};

export function PictureBar({
  editor,
  root,
  onReplace,
}: {
  editor: Editor;
  root: HTMLElement;
  onReplace: () => void;
}) {
  const now = useEditorValue(editor, chosen);
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bar.current;
    const figure = now && editor.view.nodeDOM(now.pos);
    const frame = figure instanceof HTMLElement ? figure.querySelector(".doc-frame") : null;
    if (!el || !frame) return;
    const place = () => {
      const box = frame.getBoundingClientRect();
      const { x, y } = within(root, { left: box.left + box.width / 2, top: box.top });
      el.style.left = `${Math.max(8, Math.min(x - el.offsetWidth / 2, root.clientWidth - el.offsetWidth - 8))}px`;
      // on the picture itself, where it hides no words, unless the picture is a strip
      el.style.top = `${box.height > 140 ? y + 10 : y - el.offsetHeight - 10}px`;
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(frame);
    return () => watch.disconnect();
  }, [now, editor, root]);
  if (!now) return null;
  const set = (name: string, value: unknown) =>
    editor.view.dispatch(editor.state.tr.setNodeAttribute(now.pos, name, value));
  return (
    <div
      ref={bar}
      role="toolbar"
      aria-label={now.type === "picture" ? "Picture" : "Design"}
      onMouseDown={(e) => !(e.target instanceof HTMLInputElement) && e.preventDefault()}
      onKeyDown={(e) => e.key === "Escape" && editor.view.focus()}
      className="absolute z-(--z-panel) flex items-center gap-0.5 rounded-lg bg-surface-raised p-0.5 shadow-md"
    >
      {SIZES.map((s) => (
        <button
          key={s.width}
          type="button"
          aria-pressed={now.width === s.width}
          onClick={() => set("width", s.width)}
          className={cn(
            chip,
            "w-auto px-2 text-xs",
            now.width === s.width && "bg-surface-selected text-fg",
          )}
        >
          {s.label}
        </button>
      ))}
      <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
      {now.type === "picture" && (
        <>
          <Popover>
            <PopoverTrigger
              className={cn(chip, "w-auto px-2 text-xs data-[state=open]:bg-surface-active")}
            >
              Describe
            </PopoverTrigger>
            <PopoverContent
              className="w-72 p-2"
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                editor.view.focus();
              }}
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  set("alt", String(new FormData(e.currentTarget).get("alt") ?? "").trim());
                }}
              >
                <label htmlFor="doc-picture-alt" className="text-fg-muted text-xs">
                  For people who cannot see the picture
                  <Input
                    id="doc-picture-alt"
                    name="alt"
                    defaultValue={now.alt}
                    onBlur={(e) => set("alt", e.target.value.trim())}
                    className="mt-1.5"
                  />
                </label>
              </form>
            </PopoverContent>
          </Popover>
          <Tooltip label="Replace" side="top">
            <button type="button" aria-label="Replace picture" onClick={onReplace} className={chip}>
              <RefreshCw {...ic} />
            </button>
          </Tooltip>
        </>
      )}
      <Tooltip label="Delete" side="top">
        <button
          type="button"
          aria-label="Delete"
          onClick={() => removeBlock(editor, now.pos)}
          className={chip}
        >
          <Trash2 {...ic} />
        </button>
      </Tooltip>
    </div>
  );
}
