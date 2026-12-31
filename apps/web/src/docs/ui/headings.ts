import type { Editor } from "@tiptap/core";
import { useEffect, useState } from "react";
import { useEditorValue } from "./use-editor";

type Entry = { pos: number; level: number; text: string };

const headings = (e: Editor) => {
  const out: Entry[] = [];
  e.state.doc.forEach((n, pos) => {
    // the line of a toggle can be a heading too
    const inside = n.type.name === "toggle";
    const h = inside ? n.firstChild! : n;
    if (h.type.name === "heading" && h.textContent.trim())
      out.push({ pos: inside ? pos + 1 : pos, level: h.attrs.level, text: h.textContent });
  });
  return out;
};

// the headings of a page, which of them is being read, and the way to each
export function useHeadings(editor: Editor, scroller: HTMLElement) {
  const list = useEditorValue(editor, headings);
  const [on, setOn] = useState(0);
  useEffect(() => {
    const look = () => {
      const edge = scroller.getBoundingClientRect().top + 96;
      const above = list.filter((h) => {
        const dom = editor.view.nodeDOM(h.pos);
        return dom instanceof HTMLElement && dom.getBoundingClientRect().top <= edge;
      });
      setOn(Math.max(0, above.length - 1));
    };
    look();
    scroller.addEventListener("scroll", look, { passive: true });
    return () => scroller.removeEventListener("scroll", look);
  }, [editor, scroller, list]);
  const go = (h: Entry) => {
    const dom = editor.view.nodeDOM(h.pos);
    if (!(dom instanceof HTMLElement)) return;
    const y = dom.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollBy({ top: y - 48, behavior: calm ? "auto" : "smooth" });
    editor.commands.setTextSelection(h.pos + 1);
  };
  const top = Math.min(...list.map((h) => h.level));
  return { list: list.map((h) => ({ ...h, deep: h.level - top })), on, go };
}
