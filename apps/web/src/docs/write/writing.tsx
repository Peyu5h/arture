"use client";

import { cn } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useEditorValue, useLift, within } from "../ui/use-editor";
import { countWords } from "../ui/words";
import type { Wish } from "./ask";
import { Bar } from "./bar";
import type { Facts, Mode } from "./choices";
import { Panel } from "./panel";
import { drop, listen, proposalOf } from "./proposal";
import { below, chosen, here, type Target } from "./target";
import { titleOf, useWriter } from "./use-writer";
import "./write.css";

const GAP = 8;
const MARKS = ".doc-new, .doc-was, .doc-fading";

// where the words are that it is about, on the screen
function boundsOf(editor: Editor) {
  const now = proposalOf(editor);
  const { from, to } = now?.swap ?? editor.state.selection;
  const start = editor.view.coordsAtPos(from);
  const end = editor.view.coordsAtPos(to, to > from ? -1 : 1);
  const marks = now ? [...editor.view.dom.querySelectorAll(MARKS)] : [];
  const boxes = marks.map((m) => m.getBoundingClientRect());
  return {
    top: Math.min(start.top, ...boxes.map((b) => b.top)),
    bottom: Math.max(end.bottom, ...boxes.map((b) => b.bottom)),
    left: now ? editor.view.dom.getBoundingClientRect().left : start.left,
  };
}

// writing with Arture, in the page itself: first what to do, then the suggestion and an answer to it
export default function Writing({
  editor,
  root,
  id,
  mode,
  onDone,
}: {
  editor: Editor;
  root: HTMLElement;
  id: string;
  mode: Mode;
  onDone: () => void;
}) {
  const [about] = useState(() => {
    const { state } = editor;
    const source = mode === "change" ? chosen(state) : null;
    const { doc } = state;
    const target = source ? below(doc, source) : here(state);
    const page: Target = { kind: "blocks", from: 0, to: doc.content.size };
    const facts: Facts = {
      mode: source ? "change" : "new",
      title: titleOf(id),
      before: !!doc.textBetween(0, target.from, " ").trim(),
      long: countWords(doc.textBetween(0, doc.content.size, "\n", " ")) > 40,
    };
    return { source, target, page, facts };
  });
  const box = useRef<HTMLDivElement>(null);
  const lift = useLift();
  const writer = useWriter(editor, id);
  const { stage } = writer;
  const stale = useEditorValue(editor, (e) => proposalOf(e)?.state === "stale");
  const shown = stage?.is === "ready" && stale ? ({ is: "stale" } as const) : stage;

  const leave = () => {
    writer.stop();
    drop(editor);
    editor.view.focus();
    onDone();
  };
  const take = () => {
    if (!writer.accept()) return;
    editor.view.focus();
    onDone();
  };
  const now = useRef({ leave, take });
  now.current = { leave, take };
  useEffect(
    () =>
      listen(editor, (e) => {
        if (!proposalOf(editor)) return false;
        if (e.key === "Escape") now.current.leave();
        else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) now.current.take();
        else return false;
        return true;
      }),
    [editor],
  );

  // a click elsewhere closes the choice, but never throws away an answer
  const choosing = !stage;
  useEffect(() => {
    if (!choosing) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Element) && onDone();
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [choosing, onDone]);

  // under the words, and at the lower edge of the window while they reach past it
  const place = useCallback(() => {
    const el = box.current;
    const view = root.parentElement?.getBoundingClientRect();
    if (!el || !view || editor.isDestroyed) return;
    const at = boundsOf(editor);
    const room = view.bottom - GAP - el.offsetHeight;
    const above = at.top - GAP - el.offsetHeight;
    const under = at.bottom + GAP;
    const y = under <= room ? under : above >= view.top + GAP && !proposalOf(editor) ? above : room;
    const spot = within(root, { left: at.left, top: y });
    el.style.left = `${Math.max(GAP, Math.min(spot.x, root.clientWidth - el.offsetWidth - GAP))}px`;
    el.style.top = `${spot.y}px`;
  }, [editor, root]);
  useLayoutEffect(place);
  useEffect(() => {
    const scroller = root.parentElement;
    const watch = new ResizeObserver(place);
    watch.observe(root);
    if (box.current) watch.observe(box.current);
    editor.on("transaction", place);
    scroller?.addEventListener("scroll", place, { passive: true });
    return () => {
      watch.disconnect();
      editor.off("transaction", place);
      scroller?.removeEventListener("scroll", place);
    };
  }, [editor, root, place]);

  const begin = (wish: Wish) => {
    const { source, target, page } = about;
    if (wish.task === "summarise") writer.begin(wish, source ?? page, target);
    else writer.begin(wish, source, target);
  };
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: both roles take a name
    <div
      ref={box}
      role={shown ? "group" : "dialog"}
      aria-label={shown ? "Suggestion by Arture" : "Write with Arture"}
      style={{ "--lift": `${lift}px` } as React.CSSProperties}
      className={cn(
        "doc-write absolute z-(--z-panel) rounded-lg bg-surface-raised shadow-md",
        shown && "doc-write-bar",
      )}
    >
      {shown ? (
        <Bar
          stage={shown}
          onAccept={take}
          onReject={leave}
          onAgain={() => writer.repeat()}
          onFollow={writer.repeat}
        />
      ) : (
        <Panel facts={about.facts} onWish={begin} onClose={leave} />
      )}
    </div>
  );
}
