import type { Editor } from "@tiptap/core";
import { useEffect, useState } from "react";
import { type Entry, goTo, headingsIn } from "../nodes/contents";
import { useEditorValue } from "./use-editor";

const headings = (e: Editor) => headingsIn(e.state.doc);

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
  const top = Math.min(...list.map((h) => h.level));
  return {
    list: list.map((h) => ({ ...h, deep: h.level - top })),
    on,
    go: (h: Entry) => goTo(editor, h.pos),
  };
}
