import {
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { MIME } from "../clipboard";
import { typing } from "../on";
import { slidesOf } from "../present/deck";
import type { Viewport } from "../viewport";
import { copySlides, duplicateSlides, moveSlides, removeSlides, shiftSlides } from "./ops";

const DRAG = "application/x-arture-page";
export type Slides = ReturnType<typeof useSlides>;

// picking, keys, drag and clipboard, the same for the strip and the grid of all slides
export function useSlides(
  vp: Viewport,
  page: string,
  { columns = () => 1, onEnter }: { columns?: () => number; onEnter?: () => void } = {},
) {
  const { engine } = vp;
  const box = useRef<HTMLOListElement>(null);
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [drop, setDrop] = useState<{ id: string; after: boolean } | null>(null);
  const dragged = useRef<string[]>([]);
  const anchor = useRef(page);
  const slides = slidesOf(engine);
  const order = slides.map((s) => s.id);
  // in deck order; opening a slide some other way drops what was picked
  const sel = picked.includes(page) ? order.filter((id) => picked.includes(id)) : [page];
  const latest = useRef(sel);
  latest.current = sel;

  const button = (id: string) => box.current?.querySelector<HTMLElement>(`[data-slide="${id}"]`);
  // biome-ignore lint/correctness/useExhaustiveDependencies: when another slide opens, not on every draw
  useLayoutEffect(() => {
    button(page)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [page, order.length]);

  // a button is not a selection, so the browser sends copy and cut to the page
  useEffect(() => {
    const onCopy = (e: ClipboardEvent) => {
      if (!box.current?.contains(document.activeElement) || typing(document.activeElement)) return;
      e.preventDefault();
      e.stopPropagation();
      e.clipboardData?.setData(MIME, JSON.stringify(copySlides(engine, latest.current)));
      if (e.type === "cut") removeSlides(vp, latest.current);
    };
    window.addEventListener("copy", onCopy, true);
    window.addEventListener("cut", onCopy, true);
    return () => {
      window.removeEventListener("copy", onCopy, true);
      window.removeEventListener("cut", onCopy, true);
    };
  }, [vp, engine]);

  const show = (id: string) => id !== vp.pageId && vp.setPage(id);
  const pickTo = (id: string) => {
    const [a, b] = [Math.max(0, order.indexOf(anchor.current)), order.indexOf(id)];
    setPicked(order.slice(Math.min(a, b), Math.max(a, b) + 1));
    show(id);
  };
  const pick = (id: string) => {
    anchor.current = id;
    setPicked([id]);
    show(id);
  };

  const press = (e: MouseEvent, id: string) => {
    if (e.shiftKey) return pickTo(id);
    if (!e.metaKey && !e.ctrlKey) return pick(id);
    if (!sel.includes(id)) {
      setPicked([...sel, id]);
      anchor.current = id;
      return show(id);
    }
    const rest = sel.filter((x) => x !== id);
    if (!rest.length) return;
    setPicked(rest);
    if (id === page) show(rest[0]!);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!(e.target as HTMLElement).dataset.slide || e.altKey) return;
    const mod = e.metaKey || e.ctrlKey;
    const i = order.indexOf(page);
    const by = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -columns(),
      ArrowDown: columns(),
      Home: -i,
      End: order.length - 1 - i,
    }[e.key];
    if (by !== undefined && mod) shiftSlides(vp, sel, by < 0 ? -1 : 1);
    else if (by !== undefined) {
      const to = order[Math.min(Math.max(i + by, 0), order.length - 1)]!;
      if (e.shiftKey) pickTo(to);
      else pick(to);
    } else if (mod && e.code === "KeyA") setPicked(order);
    else if (mod && e.code === "KeyD") setPicked(duplicateSlides(vp, sel));
    else if (e.key === "Delete" || e.key === "Backspace") removeSlides(vp, sel);
    else if (e.key === "Escape" && sel.length > 1) setPicked([]);
    else if (e.key === "Enter" && !mod && onEnter) onEnter();
    else return;
    e.preventDefault();
    e.stopPropagation();
    // moved and removed buttons lose the focus
    requestAnimationFrame(() => button(vp.pageId)?.focus());
  };

  const dragOf = (id: string) => ({
    draggable: true,
    onDragStart(e: DragEvent) {
      dragged.current = sel.includes(id) ? sel : [id];
      e.dataTransfer.setData(DRAG, id);
      e.dataTransfer.effectAllowed = "move";
    },
    onDragOver(e: DragEvent) {
      if (!e.dataTransfer.types.includes(DRAG)) return;
      e.preventDefault();
      const r = e.currentTarget.getBoundingClientRect();
      const after = e.clientX > r.left + r.width / 2;
      if (drop?.id !== id || drop.after !== after) setDrop({ id, after });
    },
    onDragLeave(e: DragEvent) {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrop(null);
    },
    onDragEnd: () => setDrop(null),
    onDrop(e: DragEvent) {
      e.preventDefault();
      if (drop) moveSlides(vp, dragged.current, drop.after ? { after: id } : { before: id });
      setDrop(null);
    },
  });

  return { box, slides, page, sel, drop, pick, setPicked, press, onKeyDown, dragOf };
}
