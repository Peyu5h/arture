"use client";

import { SegmentedControl, toast } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { useEffect, useState, useSyncExternalStore } from "react";
import type * as Y from "yjs";
import { pin, snug, tieOf } from "./anchor";
import { Composer } from "./composer";
import { Margin } from "./margin";
import { useMe } from "./me";
import { Sheet } from "./sheet";
import { put, remove, reply, setDone, type Thread } from "./store";
import { type Acts, ThreadCard } from "./thread";
import { type Draft, useThreads } from "./use-threads";
import "./comments.css";

const WIDE = "(min-width: 1240px)";
const useWide = () =>
  useSyncExternalStore(
    (l) => {
      const m = matchMedia(WIDE);
      m.addEventListener("change", l);
      return () => m.removeEventListener("change", l);
    },
    () => matchMedia(WIDE).matches,
  );
const key = () => crypto.randomUUID();

export default function Comments({
  editor,
  root,
  ydoc,
  adding,
  listing,
  onAdded,
  onListing,
}: {
  editor: Editor;
  root: HTMLElement;
  ydoc: Y.Doc;
  // the person wants to say something about the words that are selected
  adding: boolean;
  // all of them in a list, also the ones that are resolved
  listing: boolean;
  onAdded: () => void;
  onListing: (on: boolean) => void;
}) {
  const me = useMe();
  const wide = useWide();
  const [on, setOn] = useState<string | null>(null);
  const [tab, setTab] = useState<"open" | "done">("open");
  const [draft, setDraft] = useState<Draft | null>(null);
  const { open, done, places } = useThreads(editor, ydoc, on, draft);
  const [now, setNow] = useState(Date.now);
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
      if (el) onListing(false);
    };
    dom.addEventListener("click", click);
    return () => dom.removeEventListener("click", click);
  }, [editor, onListing]);

  const cancel = () => {
    setDraft(null);
    editor.view.focus();
  };
  const add = (text: string) => {
    if (!draft) return;
    const id = key();
    const notes = [{ id: key(), by: me, at: Date.now(), text }];
    put(ydoc, { ...draft, id, done: null, notes });
    setNow(Date.now());
    setDraft(null);
    setOn(id);
  };
  const acts: Acts = {
    onReply(id, text) {
      reply(ydoc, id, { id: key(), by: me, at: Date.now(), text });
      setNow(Date.now());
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
      now={now}
      onOpen={() => (move ? goTo(t) : setOn(t.id))}
      acts={acts}
    />
  );
  const write = draft && (
    <div className="rounded-md border border-border-control bg-surface-raised p-2.5">
      <Composer label="Add a comment" send="Comment" open onSend={add} onCancel={cancel} />
    </div>
  );

  if (listing) {
    const shown = tab === "open" ? open : done;
    return (
      <Sheet
        title="Comments"
        onClose={() => onListing(false)}
        head={
          <SegmentedControl
            label="Which comments"
            value={tab}
            onChange={setTab}
            items={[
              { value: "open", label: `Open ${open.length || ""}` },
              { value: "done", label: `Resolved ${done.length || ""}` },
            ]}
          />
        }
      >
        {shown.map((t) => card(t, true))}
        {!shown.length && (
          <p className="px-1 py-3 text-fg-muted text-sm">
            {tab === "open"
              ? "No open comments. Select some words in the text to add one."
              : "Nothing has been resolved yet."}
          </p>
        )}
      </Sheet>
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
