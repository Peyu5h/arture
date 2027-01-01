import type { PageNode, PdfSession } from "../session";
import { keepWidth } from "../view";

// px cut away at the top, right, bottom and left of a page as it is seen
export type Off = [top: number, right: number, bottom: number, left: number];

// a page is never cut down to less than this
export const LEAST = 24;
const fits = ({ w, h }: PageNode, [t, r, b, l]: Off) => w - l - r >= LEAST && h - t - b >= LEAST;

function cut(s: PdfSession, page: PageNode, off: Off) {
  const [t, r, b, l] = off;
  const { source } = page;
  const was = source?.off ?? [0, 0, 0, 0];
  const all = was.map((v, i) => Math.round((v + off[i]!) * 100) / 100) as Off;
  const { off: _, ...rest } = source ?? {};
  const now = source && { source: { ...rest, ...(all.some((v) => v > 0.01) && { off: all }) } };
  const things = s.engine.store.childIds(page.id).map((id) => {
    const { x, y } = s.engine.store.get(id)!;
    return { op: "update", id, props: { x: x - l, y: y - t } };
  });
  const props = { w: page.w - l - r, h: page.h - t - b, ...now };
  return [{ op: "update", id: page.id, props }, ...things];
}

// cuts strips away from these pages, with what lies on them staying in its place. a page too small
// for it is left alone; answers how many were cut
export function cropPages(s: PdfSession, cuts: ReadonlyMap<string, Off>) {
  const ops = s.pages.flatMap((page) => {
    const off = cuts.get(page.id);
    return off?.some((v) => v !== 0) && fits(page, off) ? [cut(s, page, off)] : [];
  });
  if (!ops.length) return 0;
  s.vp?.apply("Crop", ops.flat());
  if (s.vp) keepWidth(s.vp);
  return ops.length;
}

// the pages as large as their file has them
export const uncropPages = (s: PdfSession, ids: readonly string[]) =>
  cropPages(
    s,
    new Map(
      s.pages.flatMap((p) =>
        ids.includes(p.id) && p.source?.off ? [[p.id, p.source.off.map((v) => -v) as Off]] : [],
      ),
    ),
  );
