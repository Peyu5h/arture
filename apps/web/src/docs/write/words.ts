// the smallest set of cuts and additions that makes one list of tokens the other
export type Edit = { from: number; to: number; start: number; end: number };

// past this many comparisons a piece is swapped whole
const MOST = 4_000_000;

export function edits<T>(a: readonly T[], b: readonly T[], same: (x: T, y: T) => boolean): Edit[] {
  let head = 0;
  while (head < a.length && head < b.length && same(a[head]!, b[head]!)) head++;
  let tail = 0;
  const left = Math.min(a.length, b.length) - head;
  while (tail < left && same(a.at(-1 - tail)!, b.at(-1 - tail)!)) tail++;
  const n = a.length - head - tail;
  const m = b.length - head - tail;
  if (!n && !m) return [];
  const all = { from: head, to: head + n, start: head, end: head + m };
  if (!n || !m || n * m > MOST) return [all];

  // the longest run of tokens both have, from the end so that it can be read forwards
  const w = m + 1;
  const long = new Uint32Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      long[i * w + j] = same(a[head + i]!, b[head + j]!)
        ? long[(i + 1) * w + j + 1]! + 1
        : Math.max(long[(i + 1) * w + j]!, long[i * w + j + 1]!);

  const out: Edit[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && same(a[head + i]!, b[head + j]!)) {
      i++;
      j++;
      continue;
    }
    const at = { from: head + i, start: head + j };
    while ((i < n || j < m) && !(i < n && j < m && same(a[head + i]!, b[head + j]!))) {
      const cut = j >= m || (i < n && long[(i + 1) * w + j]! >= long[i * w + j + 1]!);
      if (cut) i++;
      else j++;
    }
    out.push({ ...at, to: head + i, end: head + j });
  }
  return out;
}

// changes with only a space or a comma between them read as one
export function join(all: Edit[], gap: (from: number, to: number) => boolean): Edit[] {
  const out: Edit[] = [];
  for (const e of all) {
    const last = out.at(-1);
    if (last && gap(last.to, e.from)) {
      last.to = e.to;
      last.end = e.end;
    } else out.push({ ...e });
  }
  return out;
}
