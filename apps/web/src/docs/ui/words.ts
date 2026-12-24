import type { Editor } from "@tiptap/core";
import { useEffect, useState } from "react";

const segments =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "word" })
    : null;

// languages without spaces between words are counted properly too
export function countWords(text: string) {
  if (!segments) return text.split(/\s+/).filter(Boolean).length;
  let n = 0;
  for (const s of segments.segment(text)) if (s.isWordLike) n++;
  return n;
}

const say = (n: number) => `${n.toLocaleString()} ${n === 1 ? "word" : "words"}`;

// counted when typing pauses, since a long document takes a moment
export function useWords(editor: Editor) {
  const [text, setText] = useState("");
  useEffect(() => {
    let timer = 0;
    const count = () => {
      const { doc, selection: s } = editor.state;
      const all = countWords(doc.textBetween(0, doc.content.size, "\n", " "));
      const some = s.empty ? 0 : countWords(doc.textBetween(s.from, s.to, "\n", " "));
      setText(some ? `${some.toLocaleString()} of ${say(all)}` : say(all));
    };
    const soon = () => {
      clearTimeout(timer);
      timer = window.setTimeout(count, 250);
    };
    count();
    editor.on("transaction", soon);
    return () => {
      clearTimeout(timer);
      editor.off("transaction", soon);
    };
  }, [editor]);
  return text;
}
