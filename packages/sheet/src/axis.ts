// the order of rows or columns. they carry names that never change, so cells and references
// keep their place when others come and go: plain ones are "0", "1", ...; added ones "k3f.0".
// what is stored is the list of changes, replayed here; deleted ones stay behind as dead runs,
// which is how a range knows where its lost edge was
export type Span = [prefix: string, start: number, count: number];
export type AxisChange =
  | { op: "add"; id: string; n: number; at: string; after?: boolean }
  | { op: "del"; runs: Span[] }
  | { op: "move"; runs: Span[]; at: string; after?: boolean };
type Run = { p: string; s: number; n: number; dead: boolean };

const name = (p: string, k: number) => (p ? `${p}.${k}` : String(k));
export function part(id: string): [prefix: string, k: number] {
  const dot = id.lastIndexOf(".");
  return dot < 0 ? ["", Number(id)] : [id.slice(0, dot), Number(id.slice(dot + 1))];
}

export class Axis {
  private runs: Run[];
  // where each run starts among the living
  private starts: number[] = [];
  private byPrefix = new Map<string, number[]>();
  readonly count: number;

  constructor(size: number, changes: Iterable<AxisChange> = []) {
    this.runs = [{ p: "", s: 0, n: size, dead: false }];
    for (const c of changes) this.apply(c);
    let live = 0;
    this.runs.forEach((r, i) => {
      this.starts.push(live);
      if (!r.dead) live += r.n;
      const list = this.byPrefix.get(r.p);
      if (list) list.push(i);
      else this.byPrefix.set(r.p, [i]);
    });
    this.count = live;
    for (const list of this.byPrefix.values())
      list.sort((a, b) => this.runs[a]!.s - this.runs[b]!.s);
  }

  id(i: number): string {
    // of several that start at the same place only the last is alive
    const k = last(this.starts.length, (x) => this.starts[x]! <= i);
    const r = this.runs[k]!;
    return name(r.p, r.s + i - this.starts[k]!);
  }

  // where it is, or where it would be
  pos(id: string): { i: number; dead: boolean } | null {
    const [p, k] = part(id);
    const list = this.byPrefix.get(p);
    if (!list) return null;
    const at = last(list.length, (x) => this.runs[list[x]!]!.s <= k);
    const i = list[at];
    const r = i === undefined ? undefined : this.runs[i]!;
    if (!r || k >= r.s + r.n) return null;
    return { i: this.starts[i!]! + (r.dead ? 0 : k - r.s), dead: r.dead };
  }

  index(id: string): number {
    const at = this.pos(id);
    return at && !at.dead ? at.i : -1;
  }

  // the names of a stretch of living ones, for storing
  spans(from: number, n: number): Span[] {
    const out: Span[] = [];
    this.runs.forEach((r, k) => {
      if (r.dead) return;
      const a = Math.max(from, this.starts[k]!);
      const b = Math.min(from + n, this.starts[k]! + r.n);
      if (b > a) out.push([r.p, r.s + a - this.starts[k]!, b - a]);
    });
    return out;
  }

  // position of the run that begins with this one, splitting as needed; -1 when unknown
  private cut(p: string, k: number): number {
    const i = this.runs.findIndex((r) => r.p === p && k >= r.s && k <= r.s + r.n);
    if (i < 0) return -1;
    const r = this.runs[i]!;
    if (k === r.s) return i;
    // the end of one run may be the start of another, elsewhere
    if (k === r.s + r.n) {
      const next = this.runs.findIndex((q) => q.p === p && q.s === k);
      return next < 0 ? i + 1 : next;
    }
    this.runs.splice(i + 1, 0, { ...r, s: k, n: r.s + r.n - k });
    r.n = k - r.s;
    return i + 1;
  }

  private anchor(at: string, after = false): number {
    const [p, k] = part(at);
    const i = this.cut(p, k);
    if (i < 0 || !after) return i;
    this.cut(p, k + 1);
    return i + 1;
  }

  private apply(c: AxisChange) {
    if (c.op === "add") {
      const i = this.anchor(c.at, c.after);
      if (i >= 0) this.runs.splice(i, 0, { p: c.id, s: 0, n: c.n, dead: false });
      return;
    }
    const picked = c.runs.flatMap(([p, s, n]) => {
      this.cut(p, s);
      this.cut(p, s + n);
      return this.runs.filter((r) => r.p === p && r.s >= s && r.s < s + n);
    });
    if (c.op === "del") for (const r of picked) r.dead = true;
    else {
      const set = new Set(picked);
      const [p, k] = part(c.at);
      if (picked.some((r) => r.p === p && k >= r.s && k < r.s + r.n)) return;
      this.runs = this.runs.filter((r) => !set.has(r));
      this.runs.splice(this.anchor(c.at, c.after), 0, ...picked);
    }
  }
}

// the last of n that passes, when all before it do too
export function last(n: number, ok: (i: number) => boolean): number {
  let [lo, hi] = [0, n - 1];
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (ok(mid)) lo = mid + 1;
    else hi = mid - 1;
  }
  return hi;
}
