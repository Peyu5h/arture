import type * as Y from "yjs";
import { part, type Span } from "./axis";

// one value a cell, keyed "row,column" by their lasting names. a cell is an entry of its own, so
// two people can write side by side; what arrives in bulk is laid down in blocks of 256 rows
// under "#row block,column" first, and single entries win over them (null: cleared since)
const BITS = 8;
const SIZE = 1 << BITS;
const BULK = 2048;
type Block<T> = (T | null)[];
// one value many times over is said once
type Stored<T> = Block<T> | { same: T; from: number; to: number };

const opened = new WeakMap<object, Block<unknown>>();
function open<T>(s: Stored<T> | undefined): Block<T> | undefined {
  if (!s || Array.isArray(s)) return s;
  let b = opened.get(s) as Block<T> | undefined;
  if (!b) {
    b = Array<T | null>(SIZE).fill(null).fill(s.same, s.from, s.to);
    opened.set(s, b);
  }
  return b;
}
function close<T>(b: Block<T>): Stored<T> | null {
  const from = b.findIndex((v) => v !== null);
  if (from < 0) return null;
  const to = b.findLastIndex((v) => v !== null) + 1;
  const same = b[from]!;
  const said = JSON.stringify(same);
  for (let i = from; i < to; i++)
    if (b[i] !== same && JSON.stringify(b[i]) !== said) return b.slice(0, to);
  return { same, from, to };
}

export const keyOf = (row: string, col: string) => `${row},${col}`;
export const unkey = (key: string) => key.split(",") as [row: string, col: string];
const blockKey = (p: string, b: number, col: string) => `#${p}.${b},${col}`;

export class Grid<T extends object | string | number | boolean> {
  constructor(readonly map: Y.Map<T | null | Stored<T>>) {}

  private block(p: string, b: number, col: string) {
    return open(this.map.get(blockKey(p, b, col)) as Stored<T> | undefined);
  }

  get(row: string, col: string): T | undefined {
    const own = this.map.get(keyOf(row, col)) as T | null | undefined;
    if (own !== undefined) return own ?? undefined;
    const [p, k] = part(row);
    return this.block(p, k >> BITS, col)?.[k & (SIZE - 1)] ?? undefined;
  }

  set(row: string, col: string, v: T | null) {
    const key = keyOf(row, col);
    const [p, k] = part(row);
    if (v !== null || this.block(p, k >> BITS, col)?.[k & (SIZE - 1)] != null) this.map.set(key, v);
    else if (this.map.has(key)) this.map.delete(key);
  }

  each(fn: (row: string, col: string, v: T) => void) {
    for (const key of this.map.keys()) this.eachOf(key, fn);
  }
  // what is there now by one entry of the map
  eachOf(key: string, fn: (row: string, col: string, v: T) => void) {
    const [row, col] = unkey(key);
    if (key[0] === "#")
      this.inBlock(key, (r, value) => {
        if (value !== null && !this.map.has(keyOf(r, col))) fn(r, col, value);
      });
    else {
      const v = this.map.get(key);
      if (v != null) fn(row, col, v as T);
    }
  }

  // the cells an entry of the map stands for
  cellsOf(key: string, fn: (row: string, col: string) => void) {
    const [row, col] = unkey(key);
    if (key[0] !== "#") fn(row, col);
    else this.inBlock(key, (r) => fn(r, col));
  }
  private inBlock(key: string, fn: (row: string, v: T | null) => void) {
    const [name] = unkey(key);
    const [p, b] = part(name.slice(1));
    const block = open(this.map.get(key) as Stored<T> | undefined) ?? [];
    const front = p ? `${p}.` : "";
    for (let i = 0; i < block.length; i++) fn(front + ((b << BITS) + i), block[i] ?? null);
  }

  // many at once: `read` says what goes where, undefined leaves a cell as it is
  fill(rows: Span[], cols: string[], read: (r: number, c: number) => T | null | undefined) {
    const count = rows.reduce((n, s) => n + s[2], 0) * cols.length;
    const single = [...this.map.keys()].some((k) => k[0] !== "#");
    cols.forEach((col, c) => {
      let at = 0;
      for (const [p, s, n] of rows) {
        const front = p ? `${p}.` : "";
        if (count < BULK)
          for (let i = 0; i < n; i++) {
            const v = read(at + i, c);
            if (v !== undefined) this.set(front + (s + i), col, v);
          }
        else
          for (let b = s >> BITS; b <= (s + n - 1) >> BITS; b++) {
            const old = this.block(p, b, col);
            const next: Block<T> = Array.from({ length: SIZE }, (_, i) => old?.[i] ?? null);
            const from = Math.max(s, b << BITS);
            const to = Math.min(s + n, (b + 1) << BITS);
            for (let k = from; k < to; k++) {
              const v = read(at + k - s, c);
              if (v === undefined) continue;
              next[k & (SIZE - 1)] = v;
              const key = single && keyOf(front + k, col);
              if (key && this.map.has(key)) this.map.delete(key);
            }
            const stored = close(next);
            const key = blockKey(p, b, col);
            if (stored) this.map.set(key, stored);
            else if (this.map.has(key)) this.map.delete(key);
          }
        at += n;
      }
    });
  }
}
