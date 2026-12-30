import { renderPage } from "@arture/engine";
import type { Node } from "@arture/schema";
import type { Sheets } from "./sheets";

const CLEAR = "#ffffff00";

// a page the way a design draws it, with the page of its file under what was put on it
export const drawOver =
  (sheets: Sheets): typeof renderPage =>
  (ctx, store, pageId, view, preview, image, clear = true) => {
    const page = store.get(pageId);
    if (page?.type !== "page" || !page.source)
      return renderPage(ctx, store, pageId, view, preview, image, clear);
    const scale = view.zoom * view.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (clear) ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, page.w, page.h);
    const sheet = sheets.get(page.source, scale);
    if (sheet) ctx.drawImage(sheet.canvas, 0, 0, page.w, page.h);
    const seen = new Map<string, Partial<Node>>(preview);
    seen.set(pageId, { ...seen.get(pageId), background: CLEAR } as Partial<Node>);
    renderPage(ctx, store, pageId, view, seen, image, false);
  };
