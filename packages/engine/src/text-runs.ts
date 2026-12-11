import type { TextRun } from "@arture/schema";

// key order free, and absent flags equal false or zero
const style = (r: TextRun) =>
  [r.font, r.weight, r.size, r.color, !!r.italic, !!r.underline, r.spacing ?? 0].join("|");

// merges neighbours that look the same and drops empty runs, keeping at least one
export function normalizeRuns(runs: readonly TextRun[]): TextRun[] {
  const out: TextRun[] = [];
  for (const r of runs) {
    const last = out[out.length - 1];
    if (last && style(last) === style(r))
      out[out.length - 1] = { ...last, text: last.text + r.text };
    else if (r.text) out.push({ ...r });
  }
  return out.length ? out : [{ ...runs[0]!, text: "" }];
}

// swaps the plain text under styled runs, keeping styles around the change
export function replaceText(runs: readonly TextRun[], next: string): TextRun[] {
  const prev = runs.map((r) => r.text).join("");
  let a = 0;
  while (a < prev.length && a < next.length && prev[a] === next[a]) a++;
  let b = 0;
  while (
    b < prev.length - a &&
    b < next.length - a &&
    prev[prev.length - 1 - b] === next[next.length - 1 - b]
  )
    b++;
  const ins = next.slice(a, next.length - b);
  const cut = prev.length - b;
  const clamp = (v: number, r: TextRun) => Math.min(Math.max(v, 0), r.text.length);
  let at = 0;
  let done = false;
  const out = runs.map((r) => {
    // typing at a run boundary continues the style before the cursor
    const here = !done && a <= at + r.text.length;
    if (here) done = true;
    const text =
      r.text.slice(0, clamp(a - at, r)) + (here ? ins : "") + r.text.slice(clamp(cut - at, r));
    at += r.text.length;
    return { ...r, text };
  });
  return normalizeRuns(out);
}
