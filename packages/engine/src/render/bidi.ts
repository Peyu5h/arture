const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
const ARABIC = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufefc]/;
const NUMBER = /^[\d\u0660-\u0669\u06f0-\u06f9]/;
const IN_NUMBERS = /^[.,:/\u00a0]$/;
const SIGNS = /^[+-]$/;
const BESIDE_NUMBERS = /^[#%‰°\p{Sc}]$/u;
// each opening mark before its closing one
const MIRRORED = "()[]{}<>«»‹›";

// a paragraph reads right to left when its first letter does
export const rtl = (text: string) => RTL.test(/\p{L}/u.exec(text)?.[0] ?? "");

// a bracket seen from the other side, as it is drawn among right to left words
export function mirrored(text: string) {
  const i = text.length === 1 ? MIRRORED.indexOf(text) : -1;
  return i < 0 ? text : MIRRORED[i ^ 1]!;
}

type Way = "l" | "r" | "number" | "";
const wayOf = (part: string): Way => {
  if (/\p{L}/u.test(part)) return rtl(part) ? "r" : "l";
  if (NUMBER.test(part)) return "number";
  return /[؟؛]/.test(part) ? "r" : "";
};

// how deep each word or mark of a paragraph lies: 0 and 2 are read from the left and 1 from the
// right. this is the unicode bidirectional algorithm without its control characters
export function levels(parts: readonly string[], back: boolean) {
  const base = back ? "r" : "l";
  const own = parts.map(wayOf);
  const ways = [...own];

  // numbers belong to left to right words before them, and hold the signs in and beside them
  let strong: Way = base;
  let arabic = false;
  own.forEach((way, i) => {
    if (way === "l" || way === "r") {
      strong = way;
      arabic = ARABIC.test(parts[i]!);
      return;
    }
    const part = parts[i]!;
    const number = (at: number) => own[at] === "number";
    // signs keep to numbers only where neither is arabic
    const plain = (at: number) => number(at) && !arabic && !ARABIC.test(parts[at]!);
    if (
      way ||
      (IN_NUMBERS.test(part) && number(i - 1) && number(i + 1)) ||
      (SIGNS.test(part) && plain(i - 1) && plain(i + 1)) ||
      (BESIDE_NUMBERS.test(part) && (plain(i - 1) || plain(i + 1)))
    )
      ways[i] = strong === "l" && !ARABIC.test(part) ? "l" : "number";
  });

  const near = (i: number, step: 1 | -1) => {
    let at = i + step;
    while (ways[at] === "") at += step;
    const way = ways[at] ?? base;
    return way === "number" ? "r" : way;
  };
  // the two brackets of a pair go the same way
  for (const [open, close] of pairs(parts)) {
    const inside = ways.slice(open + 1, close).flatMap((w) => (w === "number" ? "r" : w || []));
    if (!inside.length) continue;
    const way = inside.includes(base) ? base : near(open, -1);
    ways[open] = way;
    ways[close] = way;
  }
  return ways.map((way, i) => {
    const to = way || (near(i, -1) === near(i, 1) ? near(i, 1) : base);
    if (to === "number") return 2;
    return to === "r" ? 1 : back ? 2 : 0;
  });
}

function pairs(parts: readonly string[]) {
  const open: number[] = [];
  const out: [number, number][] = [];
  parts.forEach((part, i) => {
    const at = part.length === 1 ? "()[]{}".indexOf(part) : -1;
    if (at < 0) return;
    if (at % 2 === 0) open.push(i);
    else {
      const from = open.findLastIndex((o) => mirrored(parts[o]!) === part);
      if (from >= 0) out.push([open[from]!, i]);
      if (from >= 0) open.length = from;
    }
  });
  return out.sort((a, b) => a[0] - b[0]);
}

// a row as it stands from the left
export function arranged<T extends { level: number }>(row: readonly T[]) {
  const out = [...row];
  for (const level of [2, 1])
    for (let i = 0; i < out.length; i++) {
      let end = i;
      while (end < out.length && out[end]!.level >= level) end++;
      if (end > i) out.splice(i, end - i, ...out.slice(i, end).reverse());
      i = end;
    }
  return out;
}
