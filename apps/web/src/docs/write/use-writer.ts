import type { Editor } from "@tiptap/core";
import { Fragment } from "@tiptap/pm/model";
import { useCallback, useEffect, useRef, useState } from "react";
import { localDocs, UNTITLED_DOC } from "@/lib/local-docs";
import { prepare, type Ready, type Wish } from "./ask";
import type { Stage } from "./bar";
import { changes } from "./diff";
import { blocksOf, fitIn } from "./fit";
import { unpack } from "./pack";
import { accept, drop, proposalOf, propose } from "./proposal";
import { writeWith } from "./stream";
import type { Target } from "./target";

// the page is drawn again at most this often while words come in
const PACE = 80;
const PAGE = new Set(["draft", "outline"]);

type Asked = { wish: Wish; source: Target | null; answer?: string };

export const titleOf = (id: string) => {
  const title = localDocs.get(id)?.title ?? UNTITLED_DOC;
  return title === UNTITLED_DOC ? "" : title;
};

// asks for words, shows them as a suggestion in the page and puts them there when they are accepted
export function useWriter(editor: Editor, id: string) {
  const [stage, setStage] = useState<Stage | null>(null);
  const asked = useRef<Asked | null>(null);
  // where the answer was meant to go, for when it never got there
  const place = useRef<Target | null>(null);
  const work = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    work.current?.abort();
    work.current = null;
  }, []);
  // leaving takes an open suggestion along; the page itself never held it
  useEffect(
    () => () => {
      stop();
      if (!editor.isDestroyed) drop(editor);
    },
    [editor, stop],
  );

  // the answer so far in its place. false when it cannot stand there
  const show = (text: string, ready: Ready, wish: Wish, whole: boolean) => {
    const target = proposalOf(editor)?.target;
    if (!target) return { ok: false as const, error: "" };
    const read = unpack(text, ready.pack, ready.old, whole && wish.task !== "summarise");
    if (!read.ok) return read;
    const { doc } = editor.state;
    // a page that has a name keeps it
    const [first] = read.blocks;
    const named = first?.type === "heading" && first.attrs?.level === 1;
    const rest = PAGE.has(wish.task) && named && titleOf(id) && !target.from;
    const made = fitIn(doc, target, rest ? read.blocks.slice(1) : read.blocks);
    if (!made.ok) return made;
    if (whole && !changes(made.swap.old, made.swap.next, made.swap.from).length)
      return { ok: false as const, error: "Nothing here needed changing." };
    propose(editor, { target, swap: made.swap, state: whole ? "ready" : "writing" });
    return { ok: true as const };
  };

  const run = async (wish: Wish, source: Target | null, target: Target, earlier?: string) => {
    stop();
    const say = (text: string, again = false) => {
      drop(editor);
      setStage({ is: "said", text, again });
    };
    const ready = prepare(editor.state.doc, titleOf(id), wish, source, target);
    if (!ready.ok) return say(ready.error);
    asked.current = { wish, source };
    const abort = new AbortController();
    work.current = abort;
    const { from, to } = target;
    const old = editor.state.doc.slice(from, to).content;
    propose(editor, { target, swap: { from, to, old, next: Fragment.empty }, state: "writing" });
    setStage({ is: "writing" });

    let last = 0;
    const answer = await writeWith(
      id,
      earlier === undefined ? ready.ask : { ...ready.ask, earlier },
      (text) => {
        if (abort.signal.aborted || performance.now() - last < PACE) return;
        // changed by hand meanwhile: it could only be thrown away
        if (proposalOf(editor)?.state === "stale") return abort.abort("stale");
        show(text, ready, wish, false);
        last = performance.now();
      },
      abort.signal,
    );
    if (abort.signal.reason === "stale" || proposalOf(editor)?.state === "stale")
      return setStage({ is: "ready" });
    if (abort.signal.aborted || editor.isDestroyed) return;
    if (answer.kind === "note") return say(answer.text);
    if (answer.kind === "failed") return say(answer.error, answer.again);
    if (answer.kind !== "text") return;
    asked.current = { wish, source, answer: answer.text };
    const shown = show(answer.text, ready, wish, true);
    if (shown.ok) setStage({ is: "ready" });
    else say(shown.error, true);
  };

  // asked again, about the text as it is now
  const repeat = (instruction?: string) => {
    const was = asked.current;
    if (!was) return;
    const now = proposalOf(editor);
    const stale = now?.state === "stale";
    const target = now?.target ?? place.current;
    if (!target) return;
    const reads = was.source && was.wish.task !== "summarise" ? target : was.source;
    const text = reads && blocksOf(editor.state.doc, reads).length ? reads : null;
    const wish = { ...was.wish, ...(instruction !== undefined && { instruction }) };
    void run(wish, text, target, stale ? undefined : was.answer);
  };
  return {
    stage,
    begin(wish: Wish, source: Target | null, at: Target) {
      const target = wish.task === "summarise" && source ? at : (source ?? at);
      place.current = target;
      void run(wish, source, target);
    },
    repeat,
    stop,
    // takes the suggestion into the page
    accept() {
      const now = proposalOf(editor);
      const wish = asked.current?.wish;
      if (now?.state !== "ready" || !wish) return false;
      const first = now.swap.next.firstChild;
      // a page without a name takes the one its draft begins with
      const named = first?.type.name === "heading" && first.attrs.level === 1;
      if (PAGE.has(wish.task) && named && !now.swap.from && !titleOf(id)) {
        const next = now.swap.next.cut(first.nodeSize);
        if (next.size) propose(editor, { ...now, swap: { ...now.swap, next }, state: "ready" });
        localDocs.update(id, { title: first.textContent.slice(0, 200) });
      }
      return accept(editor);
    },
  };
}
