import type { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";
import { ySyncPluginKey } from "@tiptap/y-tiptap";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import type * as Y from "yjs";
import { useEditorValue } from "../ui/use-editor";
import { locate, type Range, seek, tieOf } from "./anchor";
import { mark, markedIn } from "./layer";
import { type Thread, threadsIn, watch } from "./store";

// words picked for a comment that is still being written
export type Draft = Pick<Thread, "from" | "to" | "quote">;

const byPlace = (places: Map<string, Range>) => (a: Thread, b: Thread) =>
  (places.get(a.id)?.from ?? Number.POSITIVE_INFINITY) -
    (places.get(b.id)?.from ?? Number.POSITIVE_INFINITY) || a.notes[0]!.at - b.notes[0]!.at;

// the threads of a document in the order of the page, with their words marked in it
export function useThreads(editor: Editor, ydoc: Y.Doc, on: string | null, draft: Draft | null) {
  const cache = useRef<Thread[] | null>(null);
  const threads = useSyncExternalStore(
    useCallback(
      (l) =>
        watch(ydoc, () => {
          cache.current = null;
          l();
        }),
      [ydoc],
    ),
    () => {
      cache.current ??= threadsIn(ydoc);
      return cache.current;
    },
  );
  const placesNow = () => {
    const tie = tieOf(editor.state);
    const at = threads.map(
      (t) => [t.id, locate(tie, t) ?? seek(editor.state.doc, t.quote)] as const,
    );
    return new Map(at.flatMap(([id, r]) => (r ? [[id, r] as const] : [])));
  };
  const marked = useRef(0);
  const show = () => {
    const places = placesNow();
    for (const t of threads) if (t.done) places.delete(t.id);
    const fresh = draft && locate(tieOf(editor.state), draft);
    if (fresh) places.set("draft", fresh);
    marked.current = places.size;
    mark(editor, places, draft ? "draft" : on);
  };
  const again = useRef(show);
  again.current = show;
  // biome-ignore lint/correctness/useExhaustiveDependencies: each of these changes what is marked
  useEffect(() => again.current(), [threads, on, draft]);
  // a change from another tab or an undo redraws whole blocks, and the marks in them with it
  useEffect(() => {
    const changed = ({ transaction: tr }: { transaction: Transaction }) => {
      if (!tr.docChanged) return;
      // a block that was moved here lost its marks on the way
      const lost = (markedIn(editor)?.places.size ?? 0) < marked.current;
      if (tr.getMeta(ySyncPluginKey) || lost) again.current();
    };
    editor.on("transaction", changed);
    return () => {
      editor.off("transaction", changed);
      if (!editor.isDestroyed) mark(editor, new Map(), null);
    };
  }, [editor]);
  // words come and go while the person writes
  const here = useEditorValue(editor, (e) => {
    const marked = markedIn(e)?.places ?? new Map<string, Range>();
    return [...marked].map(([id, { from, to }]) => [id, { from, to }] as const);
  });
  const places = new Map(here);
  const sorted = threads.toSorted(byPlace(places));
  return {
    places,
    open: sorted.filter((t) => !t.done),
    done: sorted.filter((t) => t.done).sort((a, b) => b.done! - a.done!),
  };
}
