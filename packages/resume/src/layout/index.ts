import type { Resume } from "../model";
import { shown } from "../model";
import { header } from "./head";
import { type Kit, kitOf, pale, SOFT } from "./kit";
import { part } from "./parts";
import { baseline, type Measure, type Piece, para, type Row, widthOf } from "./text";

export type { Measure, Piece } from "./text";
export type Page = { pieces: Piece[] };
export type Laid = { w: number; h: number; pages: Page[]; tight: number; full: number };

// the short parts, which fit a narrow column
const ASIDE = new Set(["skills", "languages", "certificates", "awards", "interests"]);

// lines onto pages. what belongs together goes over together
function flow(k: Kit, rows: Row[], pages: Page[], top: number): number {
  const bottom = k.h - k.y - (k.d.foot ? k.size : 0);
  let page = 0;
  let y = top;
  let first = true;
  for (let i = 0; i < rows.length; ) {
    let end = i;
    while (rows[end]!.keep && end < rows.length - 1) end++;
    const bunch = rows.slice(i, end + 1);
    const high = bunch.reduce((n, r, j) => n + r.h + (j || !first ? r.gap : 0), 0);
    // more than a page in one piece runs on
    if (y + high > bottom + 0.1 && !first && high < bottom - k.y) {
      page++;
      y = k.y;
      first = true;
    }
    for (const row of bunch) {
      if (y + row.h > bottom + 0.1 && !first) {
        page++;
        y = k.y;
        first = true;
      }
      y += first ? 0 : row.gap;
      first = false;
      pages[page] ??= { pieces: [] };
      pages[page]!.pieces.push(...row.draw(y));
      y += row.h;
    }
    i = end + 1;
  }
  return (page + (y - k.y) / (bottom - k.y)) as number;
}

function once(r: Resume, m: Measure, tight: number): Laid {
  const k = kitOf(r, m, tight);
  const { d } = k;
  const pages: Page[] = [{ pieces: [] }];
  const sections = shown(r);
  const full = { x: k.x, w: k.w - 2 * k.x };
  let used: number;
  if (d.side) {
    const gap = 44;
    const main = { x: k.x, w: full.w - d.side - gap };
    const aside = { x: k.x + main.w + gap, w: d.side };
    const top = header(k, main);
    const high = top.reduce((n, row, i) => n + row.h + (i ? row.gap : 0), 0);
    flow(k, top, pages, k.y);
    const y = k.y + high + (high ? k.air(18) : 0);
    // the long column is read first, then the short one
    const [long, short] = [false, true].map((s) => sections.filter((x) => ASIDE.has(x.kind) === s));
    used = flow(
      k,
      long!.flatMap((s) => part(k, s, main)),
      pages,
      y,
    );
    const ground = {
      x: aside.x - 20,
      y: 0,
      w: k.w - aside.x + 20,
      h: k.h,
      color: pale(k.color, 0.07),
    };
    used = Math.max(
      used,
      flow(
        k,
        short!.flatMap((s) => part(k, s, aside)),
        pages,
        y,
      ),
    );
    for (const p of pages) p.pieces.unshift({ t: "box", ...ground });
  } else {
    used = flow(k, [...header(k, full), ...sections.flatMap((s) => part(k, s, full))], pages, k.y);
  }
  if (d.foot && pages.length > 1)
    for (const [i, p] of pages.entries()) p.pieces.push(...foot(k, i, pages.length));
  return { w: k.w, h: k.h, pages, tight, full: used };
}

function foot(k: Kit, i: number, of: number): Piece[] {
  const style = { size: k.size * 0.85, color: SOFT };
  const y = baseline(k.h - k.y, k.size, style.size);
  const name = k.text(k.r.person.name, style);
  const count = k.text(`${i + 1} / ${of}`, style);
  return [
    { ...name, t: "text", x: k.x, y, w: widthOf(k.m, name) },
    { ...count, t: "text", x: k.w - k.x - widthOf(k.m, count), y, w: widthOf(k.m, count) },
  ];
}

// the pages of a resume. on one page it is only as tight or as wide as it has to be
export function layOut(r: Resume, m: Measure): Laid {
  const plain = once(r, m, 0);
  if (!r.look.onePage) return plain;
  const over = plain.pages.length > 1;
  let [lo, hi] = over ? [0, 1] : [-1, 0];
  let best = over ? once(r, m, 1) : plain;
  if (best.pages.length > 1) return best;
  for (let i = 0; i < 6; i++) {
    const mid = (lo + hi) / 2;
    const laid = once(r, m, mid);
    if (laid.pages.length > 1) lo = mid;
    else {
      hi = mid;
      best = laid;
    }
  }
  return best;
}
