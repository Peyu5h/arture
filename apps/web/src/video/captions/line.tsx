import { cn } from "@arture/ui";
import {
  type CaptionClip,
  captionText,
  clock,
  rewritten,
  shown,
  type TimelineOpInput,
  wordsOf,
  written,
} from "@arture/video";
import { X } from "lucide-react";
import { memo, useLayoutEffect, useRef } from "react";
import type { Session } from "../session";
import { caretIn, focusLine, lineId } from "./focus";

// one caption as text that can be typed in. the words on the stage follow while typing, and are
// written once when the caret leaves
export const Line = memo(function Line({
  session,
  clip,
  before,
  after,
  selected,
}: {
  session: Session;
  clip: CaptionClip;
  before: string | undefined;
  after: string | undefined;
  selected: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { player, tl } = session;
  const { fps } = tl.store.project;
  const text = captionText(clip);
  const at = clock(Math.floor(clip.start / fps));
  // the browser edits this text itself, so react only puts it there
  useLayoutEffect(() => {
    if (ref.current && ref.current.textContent !== text) ref.current.textContent = text;
  }, [text]);

  const said = (id: string) => {
    const c = tl.store.clip(id);
    return c?.type === "caption" ? captionText(c) : null;
  };
  const typed = () => ref.current?.textContent ?? text;
  const edits = (): TimelineOpInput[] =>
    wordsOf(typed()).join(" ") === wordsOf(text).join(" ")
      ? []
      : [
          wordsOf(typed()).length
            ? { op: "edit_caption", id: clip.id, text: typed() }
            : { op: "delete", id: clip.id },
        ];

  const commit = () => {
    const ops = edits();
    if (ops.length) session.apply("Edit caption", ops);
    else if (session.gesture) session.show(null);
    const now = said(clip.id);
    if (ref.current && now !== null) ref.current.textContent = now;
  };

  const split = (caret: number) => {
    const [a, b] = [typed().slice(0, caret), typed().slice(caret)];
    if (!a.trim()) return;
    if (!b.trim()) return after ? focusLine(after) : undefined;
    const now = `${a} ${b}`;
    const same = wordsOf(now).join(" ") === wordsOf(text).join(" ");
    const { ids, errors } = session.apply("Split caption", [
      ...(same ? [] : [{ op: "edit_caption" as const, id: clip.id, text: now }]),
      { op: "split_caption", id: clip.id, word: wordsOf(a).length, as: "tmp_next" },
    ]);
    if (!errors.length) focusLine(ids.tmp_next!);
  };

  const join = (first: string, second: string) => {
    const caret = said(first)?.length ?? 0;
    const ops = edits();
    // nothing left in it: it goes instead of being joined
    const gone = ops[0]?.op === "delete";
    session.apply("Join captions", gone ? ops : [...ops, { op: "join_caption", id: second }]);
    if (first !== clip.id) focusLine(first, gone ? "end" : caret + 1);
    else if (!gone) focusLine(first, typed().trimEnd().length);
  };

  const keys = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing) return;
    const caret = caretIn(e.currentTarget);
    const start = caret === 0;
    const end = caret === typed().length;
    const go = (fn: () => void) => {
      e.preventDefault();
      fn();
    };
    if (e.key === "Enter") return go(() => caret !== null && split(caret));
    if (e.key === "Escape") return go(() => ref.current?.blur());
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !edits().length)
      return go(() => void (e.shiftKey ? tl.history.redo() : tl.history.undo()));
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (e.key === "Backspace" && start && before) return go(() => join(before, clip.id));
    if (e.key === "Delete" && end && after) return go(() => join(clip.id, after));
    if ((e.key === "ArrowUp" || e.key === "ArrowLeft") && start && before)
      return go(() => focusLine(before, "end"));
    if ((e.key === "ArrowDown" || e.key === "ArrowRight") && end && after)
      return go(() => focusLine(after));
  };

  // the word under the caret, when nothing has been typed since it was drawn
  const jump = () => {
    const caret = ref.current && caretIn(ref.current);
    if (caret === null) return;
    const words = shown(clip);
    const i = written(words).at.findLastIndex(([from]) => from <= caret);
    player.seek(clip.start + Math.max(0, Math.ceil(words[i]?.from ?? 0)));
  };

  return (
    <li
      data-line={clip.id}
      className={cn(
        "group relative flex items-start gap-2 rounded-sm py-1 pr-7 pl-1 [contain-intrinsic-size:auto_28px] [content-visibility:auto] focus-within:bg-surface-hover hover:bg-surface-hover",
        selected && "bg-surface-active",
      )}
    >
      <button
        type="button"
        aria-label={`Go to ${at}`}
        onClick={() => {
          tl.select([clip.id]);
          player.seek(clip.start);
        }}
        className="mt-px h-5 w-9 shrink-0 rounded-xs text-right font-mono text-[11px] text-fg-muted tabular-nums hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
      >
        {at}
      </button>
      {/* biome-ignore lint/a11y/useSemanticElements: a field cannot mark the word being said */}
      <div
        ref={ref}
        id={lineId(clip.id)}
        role="textbox"
        tabIndex={0}
        dir="auto"
        aria-label={`Caption at ${at}`}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        onFocus={() => tl.select([clip.id])}
        onBlur={commit}
        onInput={() => {
          if (typed().trim())
            session.show({ clips: new Map([[clip.id, { words: rewritten(clip, typed()) }]]) });
        }}
        onClick={jump}
        onKeyDown={keys}
        onPaste={(e) => {
          e.preventDefault();
          // keeps the browser's own undo, which setting the text would lose
          const text = e.clipboardData.getData("text/plain").replace(/\s+/g, " ");
          document.execCommand("insertText", false, text);
        }}
        className="min-w-0 flex-1 cursor-text whitespace-pre-wrap break-words text-[13px] leading-[22px] outline-none"
      />
      <button
        type="button"
        aria-label={`Delete the caption at ${at}`}
        onClick={() => session.apply("Delete caption", [{ op: "delete", id: clip.id }])}
        className="absolute top-[3px] right-1 grid size-6 place-items-center rounded-xs text-fg-muted opacity-0 hover:bg-surface-active hover:text-fg focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring group-hover:opacity-100 max-md:opacity-100"
      >
        <X size={13} strokeWidth={1.5} aria-hidden />
      </button>
    </li>
  );
});
