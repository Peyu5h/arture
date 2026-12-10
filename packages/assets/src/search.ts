import { SHAPES } from "./shapes";
import type { Kind, Library, Style } from "./types";
import { STYLES } from "./types";

export type Entry = {
  id: string;
  name: string;
  set: string;
  kind: Kind;
  style: Style;
  chunk: number;
  words: string[];
  rank: number;
};
export type Filters = {
  kind?: Kind | undefined;
  set?: string | undefined;
  style?: Style | undefined;
};

const NOISE = new Set(["fill", "filled", "line", "outline", "regular", "alt", "2", "3"]);

// small hand list: the words people type that icon names rarely use
const SYN: Record<string, string[]> = {
  love: ["heart"],
  like: ["heart", "thumb"],
  home: ["house"],
  money: ["coin", "cash", "currency", "dollar", "wallet"],
  phone: ["mobile", "device", "call"],
  mail: ["email", "envelope", "inbox"],
  photo: ["image", "camera", "picture", "photo"],
  happy: ["smile", "grin", "laugh"],
  sad: ["frown", "cry"],
  party: ["confetti", "balloon", "celebration", "tada"],
  food: ["burger", "pizza", "cake", "fork", "utensils"],
  shop: ["cart", "bag", "store", "shopping"],
  sale: ["tag", "percent", "discount", "badge"],
  time: ["clock", "watch", "timer", "hourglass"],
  user: ["person", "account", "profile"],
  delete: ["trash", "bin"],
  settings: ["gear", "cog"],
  search: ["magnifying", "zoom"],
  weather: ["sun", "cloud", "rain", "snow"],
  nature: ["leaf", "tree", "plant", "flower"],
  travel: ["plane", "airplane", "luggage", "map", "globe"],
  music: ["note", "headphones", "microphone", "speaker"],
  arrow: ["arrow", "chevron", "caret"],
  check: ["check", "tick", "done"],
};

const words = (name: string) => name.split(/[-\s]+/).filter((w) => w && !NOISE.has(w));

// flattens the library rows once; shapes come first so they win ties
export function entries(lib: Library): Entry[] {
  const out: Entry[] = SHAPES.map((s, i) => ({
    id: `shape:${s.name}`,
    name: s.name,
    set: "shapes",
    kind: "shape",
    style: s.stroke ? "line" : "fill",
    chunk: -1,
    words: [...words(s.name), ...s.tags.split(" ")],
    rank: i,
  }));
  for (const [name, si, st, chunk] of lib.items) {
    const set = lib.sets[si]!;
    out.push({
      id: `${set.id}:${name}`,
      name,
      set: set.id,
      kind: set.kind,
      style: STYLES[st]!,
      chunk,
      words: words(name),
      rank: 100 + si,
    });
  }
  return out;
}

function score(e: Entry, terms: string[][], q: string) {
  let total = e.name === q ? 200 : e.name.startsWith(q) ? 80 : 0;
  for (const options of terms) {
    let best = 0;
    for (const t of options)
      for (const w of e.words)
        best = Math.max(best, w === t ? 100 : w.startsWith(t) ? 60 : w.includes(t) ? 20 : 0);
    if (!best) return 0;
    total += best;
  }
  return total - e.name.length * 0.5 - e.rank * 0.01;
}

export function search(all: readonly Entry[], query: string, filters: Filters = {}, limit = 240) {
  const q = query.trim().toLowerCase();
  const pool = all.filter(
    (e) =>
      (!filters.kind || e.kind === filters.kind) &&
      (!filters.set || e.set === filters.set) &&
      (!filters.style || e.style === filters.style),
  );
  if (!q) return { hits: pool.slice(0, limit), total: pool.length, related: [] as string[] };
  const raw = q.split(/\s+/);
  const terms = raw.map((t) => [t, ...(SYN[t] ?? [])]);
  const scored: [number, Entry][] = [];
  for (const e of pool) {
    const s = score(e, terms, q);
    if (s > 0) scored.push([s, e]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  const hits = scored.slice(0, limit).map(([, e]) => e);
  return { hits, total: scored.length, related: related(hits, raw) };
}

// frequent words among the best hits that the query did not already say
function related(hits: readonly Entry[], terms: string[]) {
  const count = new Map<string, number>();
  for (const e of hits.slice(0, 60))
    for (const w of new Set(e.words))
      if (w.length > 2 && !terms.some((t) => w.startsWith(t)))
        count.set(w, (count.get(w) ?? 0) + 1);
  return [...count]
    .filter(([, c]) => c > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([w]) => w);
}
