import type { Editor } from "@tiptap/core";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { find, foundIn, step } from "../edit/find";
import { reveal } from "../nodes/toggle";
import { chip, ic, useEditorValue } from "./use-editor";

export function FindBar({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const now = useEditorValue(editor, (e) => {
    const f = foundIn(e.state);
    return { query: f.query, count: f.hits.length, at: f.at, from: f.hits[f.at]?.from };
  });
  useEffect(() => {
    const { from, to } = editor.state.selection;
    const picked = editor.state.doc.textBetween(from, to, " ");
    if (picked && picked.length < 60) find(editor, picked);
    input.current?.focus();
    input.current?.select();
  }, [editor]);
  useEffect(() => {
    if (now.from === undefined) return;
    reveal(editor, now.from);
    const { node } = editor.view.domAtPos(now.from);
    const el = node instanceof Element ? node : node.parentElement;
    el?.scrollIntoView({ block: "center" });
  }, [now.from, editor]);

  const close = () => {
    const hit = foundIn(editor.state).hits[now.at];
    find(editor, "");
    onClose();
    if (hit) editor.commands.setTextSelection(hit);
    editor.view.focus();
  };
  return (
    <search
      data-chrome
      className="doc-find absolute top-2 right-2 z-(--z-panel) flex items-center gap-0.5 rounded-lg bg-surface-raised p-1 shadow-md"
    >
      <input
        ref={input}
        aria-label="Find in this document"
        value={now.query}
        onChange={(e) => find(editor, e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") step(editor, e.shiftKey ? -1 : 1);
          else if (e.key === "Escape") close();
          else return;
          e.preventDefault();
        }}
        placeholder="Find in this document"
        className="h-7 w-48 min-w-0 bg-transparent px-2 text-sm outline-none placeholder:text-fg-subtle"
      />
      <output className="px-1 text-right text-fg-muted text-xs tabular-nums">
        {now.query && (now.count ? `${now.at + 1} of ${now.count}` : "None")}
      </output>
      <button
        type="button"
        aria-label="Previous match"
        disabled={!now.count}
        onClick={() => step(editor, -1)}
        className={chip}
      >
        <ChevronUp {...ic} />
      </button>
      <button
        type="button"
        aria-label="Next match"
        disabled={!now.count}
        onClick={() => step(editor, 1)}
        className={chip}
      >
        <ChevronDown {...ic} />
      </button>
      <button type="button" aria-label="Close find" onClick={close} className={chip}>
        <X {...ic} />
      </button>
    </search>
  );
}
