import { localDocs } from "@/lib/local-docs";
import type { Session } from "./session";
import { paintCells } from "./view/cells";
import { paintHeads } from "./view/head";
import { Layout } from "./view/layout";
import { loadFigures } from "./view/text";
import { paper } from "./view/theme";

// the card of the dashboard shows the corner of the first sheet, light as paper is
const [W, H, OUT] = [480, 360, 0.75];

export function watchThumbnail(s: Session) {
  let timer = 0;
  let edited = false;
  const later = () => {
    clearTimeout(timer);
    timer = window.setTimeout(run, 1200);
  };
  const run = async () => {
    if (s.editing.open) return later();
    await loadFigures();
    const sheet = s.book.sheets.find((x) => !x.hidden);
    if (!sheet) return;
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [W * OUT, H * OUT];
    const ctx = canvas.getContext("2d")!;
    const at = new Layout(sheet, 1, W, H, 0, 0);
    const p = paper();
    ctx.scale(OUT, OUT);
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    for (const pane of at.panes) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(pane.x, pane.y, pane.w, pane.h);
      ctx.clip();
      paintCells(ctx, at, pane, p, { hits: null, open: null, dpr: OUT });
      ctx.restore();
    }
    paintHeads(ctx, at, p, [], OUT);
    localDocs.setThumb(s.id, canvas.toDataURL("image/webp", 0.8));
    // opening alone is not an edit, so it must not move the sheet to the top
    if (edited) localDocs.update(s.id, {});
    edited = false;
  };
  later();
  const off = s.book.onChange(() => {
    edited = true;
    later();
  });
  return () => {
    off();
    clearTimeout(timer);
  };
}
