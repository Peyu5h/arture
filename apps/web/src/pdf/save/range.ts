// "1-3, 7" as page numbers counted from 0; null when it says something else or a page that is not there
export function readRange(text: string, count: number): number[] | null {
  const parts = text.split(/[,;]/).map((p) => p.trim());
  const out: number[] = [];
  for (const part of parts.filter(Boolean)) {
    const m = /^(\d+)?\s*(?:([-–])\s*(\d+)?)?$/.exec(part);
    if (!m || (!m[1] && !m[3])) return null;
    const from = Number(m[1] ?? 1);
    const to = m[2] ? Number(m[3] ?? count) : from;
    if (from < 1 || to < 1 || from > count || to > count) return null;
    const step = to < from ? -1 : 1;
    for (let n = from; n !== to + step; n += step) out.push(n - 1);
  }
  return out.length ? out : null;
}

// the shortest way to say the same
export function sayRange(pages: readonly number[]) {
  const runs: [number, number][] = [];
  for (const n of pages) {
    const last = runs.at(-1);
    if (last && last[1] + 1 === n) last[1] = n;
    else runs.push([n, n]);
  }
  return runs.map(([a, b]) => (a === b ? `${a + 1}` : `${a + 1}-${b + 1}`)).join(", ");
}
