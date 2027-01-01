import { words as split } from "./words";

const SIZE = 48;
const SKIP = new Set(
  "a an and are as at be been but by can could do does for from get had has have he her him his how i if in into is it its just make me my need of on or our she so some something that the their them then these they this to up us want was we were what when which who will with would you your".split(
    " ",
  ),
);

// common words as rows of small numbers, near for those used alike. made by scripts/meaning.py
export class Words {
  private at: Map<string, number>;
  constructor(
    list: readonly string[],
    private table: Int8Array,
  ) {
    this.at = new Map(list.map((w, i) => [w, i]));
  }
  // rare words say more than common ones, and the list begins with the most common
  read(text: string) {
    const rows = [...new Set(split(text))].flatMap((w) => {
      const at = SKIP.has(w) ? undefined : (this.at.get(w) ?? this.at.get(w.replace(/s$/, "")));
      return at === undefined ? [] : [{ at, weight: 1 / (1 + 1000 / (at + 30)) }];
    });
    return rows.length ? rows : null;
  }
  // all of a text as one row
  sum(rows: readonly { at: number; weight: number }[]) {
    const out = new Float32Array(SIZE);
    for (const { at, weight } of rows)
      for (let i = 0; i < SIZE; i++) out[i]! += this.table[at * SIZE + i]! * weight;
    const length = Math.hypot(...out) || 1;
    return out.map((x) => x / length);
  }
  // how alike two words are, 1 for the same
  close(a: number, b: number) {
    let sum = 0;
    for (let i = 0; i < SIZE; i++) sum += this.table[a * SIZE + i]! * this.table[b * SIZE + i]!;
    return sum / (127 * 127);
  }
}

type Rows = NonNullable<ReturnType<Words["read"]>>;
type Entry = { id: string; all: Rows; parts: Float32Array[] };
const dot = (a: Float32Array, b: Float32Array) => a.reduce((n, x, i) => n + x * b[i]!, 0);

// entries by how near they are in meaning to what is asked, 0 to 1. each is given as its parts,
// since a file for two purposes is near to either
export function meaning(words: Words, entries: readonly { id: string; parts: string[] }[]) {
  const known = entries.flatMap(({ id, parts }): Entry[] => {
    const all = words.read(parts.join(" "));
    if (!all) return [];
    const sums = parts.flatMap((p) => {
      const rows = words.read(p);
      return rows ? [words.sum(rows)] : [];
    });
    return [{ id, all, parts: [words.sum(all), ...sums] }];
  });
  return (query: string): [id: string, near: number][] => {
    const asked = words.read(query);
    if (!asked) return [];
    const whole = words.sum(asked);
    const weight = asked.reduce((n, r) => n + r.weight, 0);
    return known.map(({ id, all, parts }) => {
      const near = Math.max(...parts.map((p) => dot(p, whole)));
      // every word of the question beside the word of the entry it is nearest to
      const each = asked.reduce(
        (n, r) => n + r.weight * Math.max(...all.map((e) => words.close(r.at, e.at))),
        0,
      );
      return [id, Math.max(0, (near + each / weight) / 2)];
    });
  };
}
