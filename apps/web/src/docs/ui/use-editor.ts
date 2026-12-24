import type { Editor } from "@tiptap/core";
import { useRef, useSyncExternalStore } from "react";

// a small value read from the editor; the caller draws again only when it changes
export function useEditorValue<T>(editor: Editor, read: (e: Editor) => T): T {
  const last = useRef<{ key: string; value: T } | null>(null);
  return useSyncExternalStore(
    (l) => {
      editor.on("transaction", l);
      editor.on("focus", l);
      editor.on("blur", l);
      return () => {
        editor.off("transaction", l);
        editor.off("focus", l);
        editor.off("blur", l);
      };
    },
    () => {
      const value = read(editor);
      const key = JSON.stringify(value) ?? "";
      if (last.current?.key !== key) last.current = { key, value };
      return last.current.value;
    },
  );
}

// a spot on the screen in the coordinates of the page, so it scrolls along with the text
export function within(root: HTMLElement, at: { left: number; top: number }) {
  const o = root.getBoundingClientRect();
  return { x: at.left - o.left, y: at.top - o.top };
}

export const chip =
  "grid size-7 shrink-0 place-items-center rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active disabled:text-fg-disabled disabled:hover:bg-transparent";
export const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true };
