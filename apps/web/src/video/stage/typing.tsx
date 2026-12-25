import type { ClipOf } from "@arture/video";
import { useLayoutEffect, useRef } from "react";
import { fallbackCss } from "@/lib/indic-fonts";
import type { Session } from "../session";
import { type Fit, spotOf, valueNow } from "./geometry";
import { fieldFor, pinned } from "./words";

const REST = 400;
const textOf = (session: Session, id: string) => {
  const c = session.tl.store.clip(id);
  return c?.type === "text" ? c : null;
};
function saveText(session: Session, id: string, text: string) {
  const was = textOf(session, id);
  if (!was || was.text === text) return;
  session.apply("Edit text", [{ op: "update", id, props: pinned(session, was, { text }) }]);
}

// a field laid exactly over a text on the picture: the canvas goes on drawing the letters, the
// field only shows the caret and what is chosen
export function Typing({
  session,
  clip,
  fit,
  onDone,
}: {
  session: Session;
  clip: ClipOf<"text">;
  fit: Fit;
  onDone: () => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const { id } = clip;
  useLayoutEffect(() => ref.current!.select(), []);

  const timer = useRef(0);
  // all that is typed is one step to undo, however often it was saved on the way
  useLayoutEffect(() => {
    const { history } = session.tl;
    const el = ref.current!;
    const save = () => saveText(session, id, el.value);
    history.beginGroup();
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      clearTimeout(timer.current);
      save();
      // a text left empty goes away, as in other tools
      if (!el.value.trim()) session.apply("Delete", [{ op: "delete", id }]);
      history.endGroup();
    };
  }, [session, id]);

  return (
    <textarea
      ref={ref}
      // biome-ignore lint/a11y/noAutofocus: opened by asking to type here
      autoFocus
      aria-label="Text on the picture"
      dir="auto"
      defaultValue={clip.text}
      maxLength={2000}
      spellCheck={false}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onChange={(e) => {
        const was = textOf(session, id);
        if (!was) return;
        const text = e.target.value;
        const props = pinned(session, was, { text });
        session.show({ clips: new Map([[id, props]]) });
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => saveText(session, id, text), REST);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" && !(e.key === "Enter" && (e.metaKey || e.ctrlKey))) return;
        e.preventDefault();
        onDone();
      }}
      // another window coming to the front is not the end of it
      onBlur={() => document.hasFocus() && session.use(null)}
      className="pointer-events-auto absolute top-0 left-0 z-10 m-0 origin-top-left resize-none overflow-hidden whitespace-pre-wrap break-normal border-0 bg-transparent p-0 text-transparent caret-selection outline-none [font-kerning:normal] [overflow-wrap:break-word] [text-rendering:geometricPrecision] selection:bg-selection/40 selection:text-transparent"
      style={{
        ...fieldFor(clip, spotOf(session, clip, fit), valueNow(session, clip, "scale"), fit),
        fontFamily: fallbackCss(clip.font),
        fontWeight: clip.weight,
        lineHeight: 1.15,
        textAlign: clip.align,
      }}
    />
  );
}
