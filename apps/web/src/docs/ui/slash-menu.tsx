import { cn } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { localDocs } from "@/lib/local-docs";
import { type Block, findBlocks } from "../edit/block-list";
import { closeSlash, slashKeys, slashOf } from "../edit/slash";
import { linkTo } from "../nodes/page-link";
import { pageRows, type Row } from "./page-rows";
import { useEditorValue, within } from "./use-editor";

const WIDTH = 256;
const HEIGHT = 336;
const LIST = "doc-slash-menu";

export function SlashMenu({
  id,
  editor,
  root,
  onPick,
}: {
  id: string;
  editor: Editor;
  root: HTMLElement;
  onPick: (b: Block) => void;
}) {
  const slash = useEditorValue(editor, (e) => slashOf(e.state));
  const [on, setOn] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const inTable = editor.isActive("table");
  const inColumns = editor.isActive("columns");
  const pages = !!slash && slash.sign !== "/";
  const put = (what: Parameters<typeof editor.commands.insertContent>[0]) =>
    editor.chain().insertContent(what).insertContent(" ").focus().run();
  const found: Row[] = !slash
    ? []
    : pages
      ? pageRows(
          docs.filter((d) => d.id !== id),
          slash.query,
          {
            link: (d) => put(linkTo(d)),
            say: (text) => put(text),
            make: (title) => put(linkTo(localDocs.createDoc({ title, parent: id }))),
          },
        )
      : findBlocks(slash.query)
          .filter((b) => !(inTable && b.id === "table"))
          .filter((b) => !((inTable || inColumns) && b.id.startsWith("columns")))
          .map((b) => ({ ...b, run: () => onPick(b) }));
  const at = Math.min(on, Math.max(0, found.length - 1));
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new search starts at the top
  useEffect(() => setOn(0), [slash?.query, slash?.from]);

  const pick = (row: Row) => {
    const now = slashOf(editor.state);
    if (!now) return;
    const { tr, selection } = editor.state;
    editor.view.dispatch(closeSlash(tr.delete(now.from, selection.from)));
    row.run();
  };
  const state = useRef({ found, at, pick });
  state.current = { found, at, pick };
  const open = !!slash;
  useEffect(() => {
    if (!open) return;
    slashKeys.handle = (e) => {
      const { found, at, pick } = state.current;
      const block = found[at];
      if (e.key === "Escape") editor.view.dispatch(closeSlash(editor.state.tr));
      else if (!block) return false;
      else if (e.key === "ArrowDown") setOn((at + 1) % found.length);
      else if (e.key === "ArrowUp") setOn((at - 1 + found.length) % found.length);
      else if (e.key === "Enter" || e.key === "Tab") pick(block);
      else return false;
      e.preventDefault();
      return true;
    };
    return () => {
      slashKeys.handle = null;
    };
  }, [open, editor]);

  const current = found[at]?.id;
  useLayoutEffect(() => {
    const { dom } = editor.view;
    if (!open || !current) return;
    dom.setAttribute("aria-controls", LIST);
    dom.setAttribute("aria-activedescendant", `${LIST}-${current}`);
    // only the menu scrolls, never the page behind it
    const el = document.getElementById(`${LIST}-${current}`);
    const box = list.current;
    if (el && box) {
      if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop - 4;
      const under = el.offsetTop + el.offsetHeight + 4 - box.clientHeight;
      if (under > box.scrollTop) box.scrollTop = under;
    }
    return () => {
      dom.removeAttribute("aria-controls");
      dom.removeAttribute("aria-activedescendant");
    };
  }, [open, current, editor]);

  if (!slash) return null;
  const caret = editor.view.coordsAtPos(slash.from);
  const { x, y } = within(root, caret);
  // what the keyboard and the bar above it leave free on a phone
  const phone = window.innerWidth < 768 ? 52 : 0;
  const bottom = (window.visualViewport?.height ?? window.innerHeight) - phone;
  const under = bottom - caret.bottom - 16;
  const above = caret.top - 64;
  const room = under >= HEIGHT || under >= above;
  const height = Math.max(120, Math.min(HEIGHT, room ? under : above));
  return (
    <div
      style={{
        left: Math.max(8, Math.min(x - 8, root.clientWidth - WIDTH - 8)),
        top: room ? y + caret.bottom - caret.top + 6 : y - 6,
        width: WIDTH,
      }}
      className={cn(
        "absolute z-(--z-menu) rounded-md bg-surface-raised text-sm shadow-md",
        !room && "doc-above",
      )}
    >
      <div
        ref={list}
        id={LIST}
        role="listbox"
        aria-label={pages ? "Pages" : "Blocks"}
        className="relative overflow-y-auto p-1"
        style={{ maxHeight: height }}
      >
        {found.map((b, i) => (
          // biome-ignore lint/a11y/useKeyWithClickEvents: the keys are answered in the text itself
          <div
            key={b.id}
            id={`${LIST}-${b.id}`}
            role="option"
            tabIndex={-1}
            aria-selected={i === at}
            onMouseDown={(e) => e.preventDefault()}
            onMouseMove={() => i !== at && setOn(i)}
            onClick={() => pick(b)}
            className={cn(
              "flex h-8 items-center gap-2.5 rounded-sm px-2 text-fg-muted",
              i === at && "bg-surface-hover text-fg",
            )}
          >
            <b.Icon
              size={15}
              className="shrink-0"
              strokeWidth={1.5}
              absoluteStrokeWidth
              aria-hidden
            />
            <span className="truncate text-fg">{b.label}</span>
            {b.hint && (
              <span
                className={cn("ml-auto shrink-0 text-2xs text-fg-subtle", !pages && "font-mono")}
              >
                {b.hint}
              </span>
            )}
          </div>
        ))}
        {!found.length && <p className="px-2 py-1.5 text-fg-muted">No block called that</p>}
      </div>
    </div>
  );
}
