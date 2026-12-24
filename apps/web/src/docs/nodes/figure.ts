import type { Editor } from "@tiptap/core";

const MIN = 20;

// the frame around something visual in the page: it sits in the middle of the column and
// either side can be dragged to size it
export function figure(editor: Editor, getPos: () => number | undefined, width: number) {
  const dom = document.createElement("figure");
  const frame = document.createElement("div");
  frame.className = "doc-frame";
  frame.contentEditable = "false";
  const size = (w: number) => {
    dom.style.setProperty("--w", `${w}%`);
  };
  size(width);
  for (const side of ["left", "right"] as const) {
    const grip = document.createElement("span");
    grip.className = "doc-size";
    grip.dataset.side = side;
    grip.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      grip.setPointerCapture(e.pointerId);
      const start = frame.getBoundingClientRect().width;
      const full = dom.getBoundingClientRect().width;
      let now = width;
      const move = (m: PointerEvent) => {
        const dx = (m.clientX - e.clientX) * (side === "left" ? -2 : 2);
        now = Math.round(Math.max(MIN, Math.min(100, ((start + dx) / full) * 100)));
        size(now);
      };
      grip.addEventListener("pointermove", move);
      grip.addEventListener(
        "lostpointercapture",
        () => {
          grip.removeEventListener("pointermove", move);
          const pos = getPos();
          if (pos === undefined || now === width) return;
          editor.view.dispatch(editor.state.tr.setNodeAttribute(pos, "width", now));
        },
        { once: true },
      );
    });
    frame.append(grip);
  }
  return {
    dom,
    frame,
    size: (w: number) => {
      width = w;
      size(w);
    },
  };
}

export const widthAttr = {
  default: 100,
  parseHTML: (el: HTMLElement) => Number(el.dataset.width) || 100,
  renderHTML: (a: { width?: number }) => ({ "data-width": a.width }),
};
