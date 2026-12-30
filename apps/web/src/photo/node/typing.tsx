import { replaceText } from "@arture/engine";
import { change } from "@arture/photo";
import type { NodeOf } from "@arture/schema";
import { useEffect, useLayoutEffect, useRef } from "react";
import { fitText } from "@/editor/text/fit";
import { fallbackCss } from "@/lib/indic-fonts";
import type { Session } from "../session";
import { applied, nodeOf } from "./edit";
import { isText } from "./make";

const textOf = (s: Session, id: string) => {
  const l = s.photo.layer(id);
  return isText(l) ? { l, n: nodeOf(l) as NodeOf<"text"> } : null;
};
const wordsOf = (n: NodeOf<"text">) => n.runs.map((r) => r.text).join("");

// a field laid exactly over the words: the picture goes on drawing the letters, the field only
// shows the caret and what is chosen
export function Typing({ s, id }: { s: Session; id: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const now = textOf(s, id);
  useLayoutEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  useEffect(() => {
    const put = () => {
      const [el, t] = [ref.current, textOf(s, id)];
      if (!el || !t) return;
      const { l, n } = t;
      const k = (l.w / l.size[0]) * s.camera.zoom;
      const m = s.camera.toWindow({ x: l.x + l.w / 2, y: l.y + l.h / 2 });
      // a small field makes a phone zoom in
      const size = Math.max(16, (n.runs[0]!.size * k) / 2);
      const grow = (n.runs[0]!.size * k) / size;
      // room for the next letter, so that a line that grows does not wrap before it has grown
      const more = n.autoSize === "width" ? size * 2 : 0;
      const [w, h] = [(n.w * k) / grow + more, (n.h * k) / grow];
      const side = n.align === "center" ? more / 2 : n.align === "right" ? more : 0;
      Object.assign(el.style, {
        fontSize: `${size}px`,
        width: `${w}px`,
        height: `${h}px`,
        lineHeight: String(n.lineHeight),
        letterSpacing: `${((n.runs[0]!.spacing ?? 0) * k) / grow}px`,
        transform: `translate(${m.x}px, ${m.y}px) rotate(${l.rotation}deg) translate(${(-n.w * k) / 2}px, ${(-n.h * k) / 2}px) scale(${grow}) translateX(${-side}px)`,
      });
    };
    put();
    return s.onDraw(put);
  }, [s, id]);

  if (!now) return null;
  const { n } = now;
  const [run] = n.runs;
  return (
    <textarea
      ref={ref}
      data-own
      aria-label="Text on the picture"
      dir="auto"
      defaultValue={wordsOf(n)}
      maxLength={5000}
      spellCheck={false}
      onChange={(e) => {
        const t = textOf(s, id);
        if (!t) return;
        const runs = replaceText(t.n.runs, e.target.value);
        const name = e.target.value.trim().slice(0, 40) || "Text";
        const patch = applied(t.l, { runs, ...fitText(t.n, runs) });
        change(s.photo, id, { ...patch, name }, "type");
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" && !(e.key === "Enter" && (e.metaKey || e.ctrlKey))) return;
        e.preventDefault();
        e.stopPropagation();
        s.type(null);
      }}
      // another window coming to the front is not the end of it, nor is a press on its settings
      onBlur={(e) => {
        const to = e.relatedTarget;
        if (document.hasFocus() && !(to instanceof Element && to.closest("aside"))) s.type(null);
      }}
      className="absolute top-0 left-0 z-10 m-0 origin-top-left resize-none overflow-hidden whitespace-pre-wrap break-normal border-0 bg-transparent p-0 text-transparent caret-selection outline-none [font-kerning:normal] [overflow-wrap:break-word] [text-rendering:geometricPrecision] selection:bg-selection/40 selection:text-transparent"
      style={{
        fontFamily: fallbackCss(run!.font),
        fontWeight: run!.weight,
        fontStyle: run!.italic ? "italic" : "normal",
        textAlign: n.align,
      }}
    />
  );
}
