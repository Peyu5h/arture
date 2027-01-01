import type { Editor } from "@tiptap/core";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { localDocs, UNTITLED_DOC } from "@/lib/local-docs";

export const useTitle = (id: string) => {
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  return docs.find((d) => d.id === id)?.title ?? UNTITLED_DOC;
};

// the name of the document is its first line. it is stored with the list of documents, where the
// dashboard reads and renames it
export function Title({ id, editor }: { id: string; editor: Editor | null }) {
  const saved = useTitle(id);
  const shown = saved === UNTITLED_DOC ? "" : saved;
  const [text, setText] = useState(shown);
  const box = useRef<HTMLTextAreaElement>(null);
  const timer = useRef(0);

  // renamed somewhere else, or filled in by an import
  useEffect(() => {
    if (!timer.current) setText(shown);
  }, [shown]);
  const save = (value: string) => {
    clearTimeout(timer.current);
    timer.current = 0;
    const title = value.replace(/\s+/g, " ").trim() || UNTITLED_DOC;
    if (localDocs.get(id)?.title !== title) localDocs.update(id, { title });
  };
  const type = (value: string) => {
    const line = value.replace(/\n/g, " ");
    setText(line);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => save(line), 300);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: the box grows with its text
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const grow = () => {
      el.style.height = "0";
      el.style.height = `${el.scrollHeight}px`;
    };
    grow();
    const watch = new ResizeObserver(grow);
    watch.observe(el.parentElement!);
    // other letters have other widths
    document.fonts.addEventListener("loadingdone", grow);
    return () => {
      watch.disconnect();
      document.fonts.removeEventListener("loadingdone", grow);
    };
  }, [text]);

  return (
    <>
      <h1 className="sr-only">{saved}</h1>
      <textarea
        ref={box}
        rows={1}
        aria-label="Document title"
        value={text}
        placeholder="Untitled"
        onChange={(e) => type(e.target.value)}
        onBlur={(e) => save(e.target.value)}
        onKeyDown={(e) => {
          const end = e.currentTarget.selectionStart === text.length;
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter" || e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey)) {
            if (e.key === "ArrowDown" && !end) return;
            e.preventDefault();
            // at once, or the next letters still land in the title
            editor?.commands.setTextSelection(1);
            editor?.view.focus();
          }
        }}
        className="doc-title mt-1 mb-4 block w-full resize-none text-balance overflow-hidden bg-transparent font-semibold text-4xl outline-none "
      />
    </>
  );
}
