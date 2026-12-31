import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { PdfSession } from "../session";
import { useSession } from "../use-session";
import { isNote, type Note } from "./note";

// what a chosen note says, beside it
export function NoteCard({ s }: { s: PdfSession }) {
  useSession(s);
  const [id, ...more] = s.engine.selected;
  const n = id && !more.length ? s.engine.store.get(id) : undefined;
  // a step back that changes its words begins it again
  return isNote(n) ? <Card key={`${n.id} ${n.name}`} s={s} n={n} /> : null;
}

const WIDE = 240;
function Card({ s, n }: { s: PdfSession; n: Note }) {
  const ref = useRef<HTMLDivElement>(null);
  const { vp, engine } = s;
  const { id } = n;
  useEffect(() => {
    if (!vp) return;
    return vp.onPaint(() => {
      const [el, at] = [ref.current, engine.store.get(id)];
      if (!el || !at) return;
      const { x, y, zoom } = vp.view;
      const [w, h] = [vp.canvas.clientWidth, vp.canvas.clientHeight];
      const right = (at.x + at.w - x) * zoom + 10;
      const left = right + WIDE < w ? right : Math.max(8, (at.x - x) * zoom - WIDE - 10);
      const top = Math.max(8, Math.min((at.y - y) * zoom, h - el.offsetHeight - 8));
      el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    });
  }, [vp, engine, id]);
  const words = useRef<HTMLTextAreaElement>(null);
  const keep = useCallback(() => {
    const [el, now] = [words.current, engine.store.get(id)];
    if (now && el && el.value !== el.defaultValue && el.value !== now.name)
      vp?.apply("Write a note", [{ op: "update", id, props: { name: el.value } }]);
  }, [vp, engine, id]);
  // the card can go before the text loses the focus
  useLayoutEffect(() => {
    // a new one is there to be written
    if (!words.current?.value) words.current?.focus();
    return keep;
  }, [keep]);
  return (
    <div
      ref={ref}
      className="absolute top-0 left-0 z-10 rounded-md border border-border bg-surface p-1"
      style={{ width: WIDE }}
    >
      <textarea
        ref={words}
        aria-label="Note"
        defaultValue={n.name}
        placeholder="Write a note"
        onBlur={keep}
        onKeyDown={(e) => {
          if (e.key !== "Escape" && !(e.key === "Enter" && (e.metaKey || e.ctrlKey))) return;
          e.stopPropagation();
          engine.select([]);
          vp?.canvas.focus();
        }}
        className="block field-sizing-content max-h-60 min-h-16 w-full resize-none rounded-sm bg-transparent px-2 py-1.5 text-sm leading-relaxed outline-none placeholder:text-fg-subtle"
      />
    </div>
  );
}
