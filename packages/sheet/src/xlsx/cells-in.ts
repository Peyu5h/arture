import type { Content, Result } from "../sheet";
import { attributes, decoded, words } from "./xml";

export type Shared = { from: number; dr: number; dc: number };
export type Read = {
  // by column, then by row
  cells: Map<number, (Content | { shared: Shared })[]>;
  looks: Map<number, number[]>;
  // what formulas came to when the file was saved
  results: { r: number; c: number; v: Result }[];
  masters: Map<number, { r: number; c: number; f: string }>;
  rows: { r: number; at: Record<string, string> }[];
};

const ROW = /<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g;
const CELL = /<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g;
const VALUE = /<(?:\w+:)?v\b[^>]*>([^<]*)</;
const FORMULA = /<(?:\w+:)?f\b([^>]*?)(?:\/>|>([^<]*)<)/;
const TEXT = /<(?:\w+:)?t\b[^>]*>([^<]*)</g;
const PHONETIC = /<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g;
const NAME = /\br="([A-Z]+)(\d+)"/;
const KIND = /\bt="(\w+)"/;
const LOOK = /\bs="(\d+)"/;

// words that may come in runs of several looks
export const joined = (xml: string) =>
  words([...xml.replace(PHONETIC, "").matchAll(TEXT)].map((m) => m[1]!).join(""));

const letters = new Map<string, number>();
function column(s: string) {
  let c = letters.get(s);
  if (c === undefined) {
    c = 0;
    for (let i = 0; i < s.length; i++) c = c * 26 + s.charCodeAt(i) - 64;
    letters.set(s, --c);
  }
  return c;
}

function put<T>(map: Map<number, T[]>, c: number, r: number, v: T) {
  const list = map.get(c) ?? [];
  list[r] = v;
  map.set(c, list);
}

export function readCells(xml: string, strings: string[], plain: (look: number) => boolean): Read {
  const out: Read = {
    cells: new Map(),
    looks: new Map(),
    results: [],
    masters: new Map(),
    rows: [],
  };
  let r = -1;
  for (const [, head, inner = ""] of xml.matchAll(ROW)) {
    const at = attributes(head!);
    r = at.r ? Number(at.r) - 1 : r + 1;
    if (at.ht || at.hidden || at.s) out.rows.push({ r, at });
    let c = -1;
    for (const [, tag, body] of inner.matchAll(CELL)) {
      const name = NAME.exec(tag!);
      c = name ? column(name[1]!) : c + 1;
      const look = Number(LOOK.exec(tag!)?.[1] ?? 0);
      if (!plain(look)) put(out.looks, c, r, look);
      if (!body) continue;
      const kind = KIND.exec(tag!)?.[1] ?? "n";
      const raw = VALUE.exec(body)?.[1];
      const v = kind === "inlineStr" ? joined(body) : saved(kind, raw, strings);
      const f = body.includes("<") && FORMULA.exec(body);
      if (!f) {
        if (v !== null) put(out.cells, c, r, typeof v === "object" ? v.error : v);
        continue;
      }
      if (v !== null) out.results.push({ r, c, v });
      const how = attributes(f[1]!);
      const text = f[2] ? `=${decoded(f[2])}` : "";
      const group = how.t === "shared" ? Number(how.si) : -1;
      const first = out.masters.get(group);
      if (group >= 0 && !text && first)
        put(out.cells, c, r, { shared: { from: group, dr: r - first.r, dc: c - first.c } });
      else if (text) {
        if (group >= 0) out.masters.set(group, { r, c, f: text });
        put(out.cells, c, r, { f: text });
      } else if (v !== null) put(out.cells, c, r, typeof v === "object" ? v.error : v);
    }
  }
  return out;
}

function saved(kind: string, raw: string | undefined, strings: string[]): Result | null {
  if (raw === undefined) return null;
  if (kind === "s") return strings[Number(raw)] ?? "";
  if (kind === "str") return words(raw);
  if (kind === "b") return raw === "1" || raw === "true";
  if (kind === "e") return { error: decoded(raw) };
  if (kind === "d") return Date.parse(raw.length > 10 ? `${raw}Z` : raw) / 86_400_000 + 25_569;
  const n = Number(raw);
  return raw.trim() === "" || Number.isNaN(n) ? null : n;
}
