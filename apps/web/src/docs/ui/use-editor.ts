import type { Editor } from "@tiptap/core";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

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

const ELSEWHERE = ".doc-title, header, search, nav, aside[data-chrome], [role=dialog]";

// whether the person is in the text, or in one of the bars and menus that belong to it. looked at
// a moment later, since the focus passes through nowhere on its way into a menu
export function useNear() {
  const [near, setNear] = useState(false);
  useEffect(() => {
    let timer = 0;
    const look = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const at = document.activeElement;
        setNear(!!at && at !== document.body && !at.closest(ELSEWHERE));
      }, 20);
    };
    look();
    document.addEventListener("focusin", look);
    document.addEventListener("focusout", look);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("focusin", look);
      document.removeEventListener("focusout", look);
    };
  }, []);
  return near;
}

// a spot on the screen in the coordinates of the page, so it scrolls along with the text
export function within(root: HTMLElement, at: { left: number; top: number }) {
  const o = root.getBoundingClientRect();
  return { x: at.left - o.left, y: at.top - o.top };
}

export const chip =
  "grid size-7 shrink-0 place-items-center rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active disabled:text-fg-disabled disabled:hover:bg-transparent";
export const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true };

// how far the keyboard of a phone covers the page
export function useLift() {
  const [lift, setLift] = useState(0);
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const place = () => setLift(Math.max(0, window.innerHeight - v.height - v.offsetTop));
    place();
    v.addEventListener("resize", place);
    v.addEventListener("scroll", place);
    return () => {
      v.removeEventListener("resize", place);
      v.removeEventListener("scroll", place);
    };
  }, []);
  return lift;
}

// whether the page is at least that many px wide, beside whatever panels are open
export function useRoom(page: HTMLElement, px: number) {
  const [room, setRoom] = useState(() => page.clientWidth >= px);
  useEffect(() => {
    const watch = new ResizeObserver(() => setRoom(page.clientWidth >= px));
    watch.observe(page);
    return () => watch.disconnect();
  }, [page, px]);
  return room;
}
