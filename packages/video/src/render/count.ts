import { setFont } from "@arture/engine";
import type { Ctx } from "./compose";
import type { Piece } from "./write";

const NUMBER = /\d+(?:[.,]\d+)*/;

export interface Count {
  piece: Piece;
  before: string;
  number: string;
  after: string;
  // what the number sits against: -1 what is before it, 1 what is after it
  side: number;
}

// the first number in a text, which is the one that counts up
export function counted(pieces: readonly Piece[]): Count | null {
  const i = pieces.findIndex((p) => /\d/.test(p.text));
  const piece = pieces[i];
  const hit = piece?.text.match(NUMBER);
  if (!piece || !hit) return null;
  const before = piece.text.slice(0, hit.index);
  const after = piece.text.slice(hit.index! + hit[0].length);
  const beside = (k: number) => pieces[i + k]?.word === piece.word;
  const side = before || beside(-1) ? -1 : after || beside(1) ? 1 : 0;
  return { piece, before, number: hit[0], after, side };
}

// part of the way to a number, written the way it is: 12,480 or 98.6
export function partOf(number: string, p: number) {
  const digits = number.replace(/\D/g, "");
  const last = number.match(/([.,])(\d+)$/);
  // three digits behind the last sign are thousands
  const decimals = last && last[2]!.length !== 3 ? last[2]!.length : 0;
  const group = number.slice(0, decimals ? -decimals - 1 : undefined).match(/[.,]/)?.[0] ?? "";
  const now = String(Math.round(Number(digits) * p)).padStart(decimals + 1, "0");
  const whole = now.slice(0, now.length - decimals).replace(/\B(?=(\d{3})+$)/g, group);
  return decimals ? `${whole}${last![1]}${now.slice(-decimals)}` : whole;
}

// each digit in a place of the same width, so the number does not tremble while it runs
export function drawCount(ctx: Ctx, c: Count, p: number, put: (text: string, x: number) => void) {
  const { piece } = c;
  if (p >= 1) return put(piece.text, piece.x);
  setFont(ctx, piece.run);
  ctx.letterSpacing = "0px";
  const wide = (s: string) => ctx.measureText(s).width;
  // as wide as the digits it ends with are on average, so it ends in its own place
  const digits = c.number.replace(/\D/g, "");
  const cell = [...digits].reduce((s, d) => s + wide(d), 0) / digits.length;
  const at = (s: string) => (/\d/.test(s) ? cell : wide(s));
  const text = partOf(c.number, 1 - (1 - p) ** 3);
  const long = [...text].reduce((s, d) => s + at(d), 0);
  const [head, tail] = [wide(c.before), wide(c.after)];
  const free = piece.w - head - tail - long;
  let x = piece.x + head + (free * (c.side + 1)) / 2;
  const start = x;
  if (c.before) put(c.before, start - head);
  for (const d of text) {
    put(d, x + (at(d) - wide(d)) / 2);
    x += at(d);
  }
  if (c.after) put(c.after, x);
}
