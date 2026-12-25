export const lineId = (id: string) => `caption-${id}`;
export const lineOf = (id: string) => document.getElementById(lineId(id));

// puts the caret in a caption's text, once it has been drawn
export function focusLine(id: string, at: number | "end" = 0) {
  requestAnimationFrame(() => {
    const el = lineOf(id);
    if (!el) return;
    el.focus();
    const text = el.firstChild;
    const long = el.textContent.length;
    getSelection()?.collapse(text ?? el, text ? Math.min(at === "end" ? long : at, long) : 0);
  });
}

// where the caret is in an element's text, or null while more than a point is selected
export function caretIn(el: HTMLElement) {
  const s = getSelection();
  if (!s?.isCollapsed || !s.anchorNode || !el.contains(s.anchorNode)) return null;
  if (s.anchorNode !== el) return s.anchorOffset;
  return s.anchorOffset ? el.textContent.length : 0;
}
