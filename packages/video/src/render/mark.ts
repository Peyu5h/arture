import type { Moment } from "../model/motion";
import type { ClipOf } from "../model/schema";
import type { Ctx } from "./compose";
import type { Piece } from "./write";

const plain = (s: string) => s.toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// numbers of the words a mark is for: all of them, or a phrase wherever it is in the text
export function marked(pieces: readonly Piece[], on?: string) {
  const said: string[] = [];
  for (const p of pieces) said[p.word] = (said[p.word] ?? "") + p.text;
  const all = said.map((_, i) => i);
  if (!on) return new Set(all);
  const want = on.split(/\s+/).map(plain).filter(Boolean);
  const from = all.find((i) => want.length && want.every((w, k) => plain(said[i + k] ?? "") === w));
  return new Set(from === undefined ? [] : want.map((_, k) => from + k));
}

const smooth = (t: number) => t * t * (3 - 2 * t);

// one stroke for each row of the marked words, drawn after the words have come
export function drawMark(ctx: Ctx, c: ClipOf<"text">, pieces: readonly Piece[], m: Moment | null) {
  const { mark, size } = c;
  if (!mark || mark.type === "ink") return;
  const on = marked(pieces, mark.on);
  const rows = new Map<number, { x: number; end: number; baseline: number }>();
  for (const p of pieces) {
    if (!on.has(p.word)) continue;
    const r = rows.get(p.line);
    const end = p.x + p.w;
    if (r) Object.assign(r, { x: Math.min(r.x, p.x), end: Math.max(r.end, end) });
    else rows.set(p.line, { x: p.x, end, baseline: p.baseline });
  }
  const only = m?.type === "draw";
  const late = only ? (m?.p ?? 1) : Math.max(0, ((m?.p ?? 1) - 0.4) / 0.6);
  const each = [...rows.values()];
  let left = smooth(m?.leaving && !only ? 1 : late) * each.reduce((s, r) => s + r.end - r.x, 0);
  ctx.save();
  // it goes with words that leave one by one
  if (m?.leaving && !only) ctx.globalAlpha *= m.p;
  ctx.fillStyle = mark.color;
  const wide = mark.type === "highlight" ? size * 0.1 : 0;
  for (const r of each) {
    const long = r.end - r.x;
    const w = Math.min(long, left);
    left -= long;
    if (w <= 0) break;
    const [y, h] =
      mark.type === "highlight"
        ? [r.baseline - size * 0.84, size * 1.08]
        : mark.type === "underline"
          ? [r.baseline + size * 0.13, size * 0.08]
          : [r.baseline - size * 0.31, size * 0.08];
    ctx.fillRect(r.x - wide, y, w + wide * 2, h);
  }
  ctx.restore();
}
