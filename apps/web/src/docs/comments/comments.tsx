"use client";

import { SegmentedControl, toast } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type * as Y from "yjs";
import { useRoom } from "../ui/use-editor";
import { pin, snug, tieOf } from "./anchor";
import { Composer } from "./composer";
import { Margin } from "./margin";
import { useMe } from "./me";
import { Sheet } from "./sheet";
import { put, remove, reply, setDone, type Thread } from "./store";
import { type Acts, ThreadCard } from "./thread";
import { type Draft, useThreads } from "./use-threads";
import "./comments.css";

// from here on there is a margin for them beside the text
const MARGIN = 1190;
const key = () => crypto.randomUUID();

export default function Comments({
  editor,
  root,
  ydoc,
  adding,
  list,
  onAdded,
}: {
  editor: Editor;
  root: HTMLElement;
  ydoc: Y.Doc;
  // the person wants to say something about the words that are selected
  adding: boolean;
  // where all of them are listed, also the ones that are resolved
  list: HTMLElement | null;
  onAdded: () => void;
}) {
  const me = useMe();
  const wide = useRoom(root, MARGIN);
  const [on, setOn] = useState<string | null>(null);
  const [tab, setTab] = useState<"open" | "done">("open");
  const [draft, setDraft] = useState<Draft | null>(null);
  const { open, done, places } = useThreads(editor, ydoc, on, draft);
  // the times move on
  const [, setNow] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!adding) return;
    const { selection, doc } = editor.state;
    const at = snug(doc, selection);
    onAdded();
    if (!at) return void toast("Select the words you want to comment on");
    setOn(null);
    const quote = doc.textBetween(at.from, at.to, " ").slice(0, 300);
    setDraft({ ...pin(tieOf(editor.state), at), quote });
  }, [adding, editor, onAdded]);

  // the words lead to their comment, and a click anywhere else in the text lets go of it
  useEffect(() => {
    const { dom } = editor.view;
    const click = (e: MouseEvent) => {
      const el = (e.target as Element).closest<HTMLElement>("[data-thread]");
      setOn(el?.dataset.thread ?? null);
    };
    dom.addEventListener("click", click);
    return () => dom.removeEventListener("click", click);
  }, [editor]);

  const cancel = () => {
    setDraft(null);
    editor.view.focus();
  };
  const add = (text: string) => {
    if (!draft) return;
    const id = key();
    const notes = [{ id: key(), by: me, at: Date.now(), text }];
    put(ydoc, { ...draft, id, done: null, notes });
    setDraft(null);
    setOn(id);
  };
  const acts: Acts = {
    onReply(id, text) {
      reply(ydoc, id, { id: key(), by: me, at: Date.now(), text });
    },
    onDone(t, is) {
      setDone(ydoc, t.id, is ? Date.now() : null);
      setOn(is ? null : t.id);
      const undo = { label: "Undo", onClick: () => setDone(ydoc, t.id, null) };
      if (is) toast("Comment resolved", { action: undo });
    },
    onRemove(t) {
      remove(ydoc, t.id);
      toast("Comment deleted", { action: { label: "Undo", onClick: () => put(ydoc, t) } });
    },
  };
  const goTo = (t: Thread) => {
    setOn(t.id);
    const at = places.get(t.id);
    if (!at) return;
    const { node } = editor.view.domAtPos(at.from);
    const el = node instanceof Element ? node : node.parentElement;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  };
  const card = (t: Thread, move = false) => (
    <ThreadCard
      key={t.id}
      thread={t}
      me={me}
      on={on === t.id}
      gone={!places.has(t.id)}
      onOpen={() => (move ? goTo(t) : setOn(t.id))}
      acts={acts}
    />
  );
  const write = draft && (
    <div className="rounded-md border border-border-control bg-surface-raised p-2.5">
      <Composer label="Add a comment" send="Comment" open onSend={add} onCancel={cancel} />
    </div>
  );

  if (list) {
    const shown = tab === "open" ? open : done;
    return createPortal(
      <>
        <SegmentedControl
          label="Which comments"
          className="w-full [&>*]:flex-1"
          value={tab}
          onChange={setTab}
          items={[
            { value: "open", label: `Open ${open.length || ""}` },
            { value: "done", label: `Resolved ${done.length || ""}` },
          ]}
        />
        {write}
        {shown.map((t) => card(t, true))}
        {!shown.length && !write && (
          <p className="text-fg-subtle text-xs">
            {tab === "open"
              ? "Select some words in the text to comment on them."
              : "Nothing has been resolved yet."}
          </p>
        )}
      </>,
      list,
    );
  }
  if (wide) {
    const all = open.map((t) => ({ id: t.id, card: card(t) }));
    if (write) all.push({ id: "draft", card: write });
    return all.length ? (
      <Margin editor={editor} root={root} on={draft ? "draft" : on}>
        {all}
      </Margin>
    ) : null;
  }
  const chosen = open.find((t) => t.id === on);
  if (!write && !chosen) return null;
  return (
    <Sheet title="Comment" onClose={write ? cancel : () => setOn(null)}>
      {write || (chosen && card(chosen))}
    </Sheet>
  );
}
