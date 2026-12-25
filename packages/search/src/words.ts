// lowercase words. latin accents go, other scripts keep their marks
export const words = (text: string): string[] =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .match(/[\p{L}\p{N}\p{M}]+/gu) ?? [];

const ENDS = [/(ation|ating|ated|ate)$/, /(?<!e)ed$|ing$/];

// plurals, -ing, -ed and -ation only: "poster" must never read as "post", nor "plane" as "plan"
export function stem(word: string): string {
  if (!/^[a-z]{4,}$/.test(word)) return word;
  let w = word
    .replace(/(?<=..)ies$/, "ie")
    .replace(/(ss|x|z|ch|sh)es$/, "$1")
    .replace(/(?<!s|u|i)s$/, "");
  const cut = ENDS.map((end) => w.replace(end, "")).find(
    (c) => c !== w && c.length > 2 && /[aeiouy]/.test(c),
  );
  if (cut)
    w = /^[^aeiou]+[aeiou][^aeiouwxy]$/.test(cut)
      ? `${cut}e`
      : cut.replace(/([^aeiouls])\1$/, "$1");
  return w.replace(/(?<=...)(ie|y)$/, "y").replace(/(?<=.....)e$/, "");
}

// edits between two words, a swap of neighbours counting once, or a number over max.
// open: whole may go on after typed ends
export function edits(typed: string, whole: string, max: number, open: boolean): number {
  const n = whole.length;
  if (typed.length - n > max || (!open && n - typed.length > max)) return max + 1;
  let before: number[] = [];
  let row = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= typed.length; i++) {
    const next = [i];
    for (let j = 1; j <= n; j++) {
      const same = typed[i - 1] === whole[j - 1];
      let best = Math.min(row[j - 1]! + (same ? 0 : 1), row[j]! + 1, next[j - 1]! + 1);
      if (i > 1 && j > 1 && typed[i - 1] === whole[j - 2] && typed[i - 2] === whole[j - 1])
        best = Math.min(best, before[j - 2]! + 1);
      next[j] = best;
    }
    if (Math.min(...next) > max) return max + 1;
    before = row;
    row = next;
  }
  return open ? Math.min(...row) : row[n]!;
}
