export function on<K extends keyof HTMLElementEventMap>(
  target: HTMLElement | Window,
  type: K,
  fn: (e: HTMLElementEventMap[K]) => void,
  opts?: AddEventListenerOptions,
) {
  target.addEventListener(type, fn as EventListener, opts);
  return () => target.removeEventListener(type, fn as EventListener, opts);
}

// a menu or dialog keeps the focus while it fades out, but the keys are for the canvas again
const OPEN = ["menu", "dialog"].map((r) => `[role=${r}]:not([data-state=closed])`).join();

// a key or clipboard event aimed at a text field, menu or dialog, not the canvas
export const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || !!t.closest(OPEN));
