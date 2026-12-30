import { toast } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { ChevronDown, ChevronUp, Replace, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { find, foundIn, replaceHit, replaceHits, step } from "../edit/find";
import { reveal } from "../nodes/toggle";
import { chip, ic, useEditorValue } from "./use-editor";

const field =
  "h-7 w-48 min-w-0 bg-transparent px-2 text-sm outline-none placeholder:text-fg-subtle";
const act = `${chip} w-auto px-2 text-xs`;

export function FindBar({
  editor,
  replacing,
  onReplacing,
  onClose,
}: {
  editor: Editor;
  replacing: boolean;
  onReplacing: (on: boolean) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const now = useEditorValue(editor, (e) => {
    const f = foundIn(e.state);
    return { query: f.query, count: f.hits.length, at: f.at, jump: f.jump };
  });
  useEffect(() => {
    const { from, to } = editor.state.selection;
    const picked = editor.state.doc.textBetween(from, to, " ");
    if (picked && picked.length < 60) find(editor, picked);
    input.current?.focus();
    input.current?.select();
  }, [editor]);
  useEffect(() => {
    const { hits, at } = foundIn(editor.state);
    const hit = now.jump && hits[at];
    if (!hit) return;
    reveal(editor, hit.from);
    const { node } = editor.view.domAtPos(hit.from);
    const el = node instanceof Element ? node : node.parentElement;
    el?.scrollIntoView({ block: "center" });
  }, [now.jump, editor]);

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
      className="doc-find absolute top-2 right-2 z-(--z-panel) rounded-lg bg-surface-raised p-1 shadow-md"
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        close();
      }}
    >
      <div className="flex items-center gap-0.5">
        <input
          ref={input}
          aria-label="Find in this document"
          value={now.query}
          onChange={(e) => find(editor, e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            step(editor, e.shiftKey ? -1 : 1);
            e.preventDefault();
          }}
          placeholder="Find in this document"
          className={field}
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
        <button
          type="button"
          aria-label="Replace"
          aria-expanded={replacing}
          onClick={() => onReplacing(!replacing)}
          className={chip}
        >
          <Replace {...ic} />
        </button>
        <button type="button" aria-label="Close find" onClick={close} className={chip}>
          <X {...ic} />
        </button>
      </div>
      {replacing && (
        <div className="mt-1 flex items-center gap-0.5 border-border border-t pt-1">
          <input
            aria-label="Replace with"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              replaceHit(editor, text);
            }}
            placeholder="Replace with"
            className={field}
          />
          <button
            type="button"
            disabled={!now.count}
            onClick={() => replaceHit(editor, text)}
            className={`${act} ml-auto`}
          >
            Replace
          </button>
          <button
            type="button"
            disabled={!now.count}
            onClick={() => {
              const n = replaceHits(editor, text);
              toast(`Replaced ${n} ${n === 1 ? "match" : "matches"}`);
            }}
            className={act}
          >
            All
          </button>
        </div>
      )}
    </search>
  );
}
