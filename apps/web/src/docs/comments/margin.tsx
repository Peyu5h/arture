import type { Editor } from "@tiptap/core";
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { within } from "../ui/use-editor";
import { markedIn } from "./layer";
import { stack } from "./stack";

// beside the text on a wide page, each card at the height of its words
export function Margin({
  editor,
  root,
  on,
  children,
}: {
  editor: Editor;
  root: HTMLElement;
  on: string | null;
  children: { id: string; card: ReactNode }[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const place = useCallback(() => {
    const el = box.current;
    if (!el || editor.isDestroyed) return;
    const places = markedIn(editor)?.places;
    const cards = [...el.querySelectorAll<HTMLElement>("[data-card]")].map((dom) => {
      const id = dom.dataset.card!;
      const at = places?.get(id);
      const top = at ? editor.view.coordsAtPos(at.from).top : null;
      const want = top === null ? 0 : within(root, { left: 0, top }).y - 8;
      return { id, dom, want, height: dom.offsetHeight };
    });
    const tops = stack(
      cards.toSorted((a, b) => a.want - b.want),
      on,
    );
    for (const { id, dom } of cards) dom.style.top = `${tops.get(id) ?? 0}px`;
  }, [editor, root, on]);
  useLayoutEffect(place);
  useEffect(() => {
    const watch = new ResizeObserver(place);
    watch.observe(root);
    for (const c of box.current?.children ?? []) watch.observe(c);
    editor.on("transaction", place);
    return () => {
      watch.disconnect();
      editor.off("transaction", place);
    };
  });
  return (
    <aside ref={box} aria-label="Comments" className="doc-margin absolute top-0">
      {children.map(({ id, card }) => (
        <div key={id} data-card={id} className="absolute inset-x-0">
          {card}
        </div>
      ))}
    </aside>
  );
}
