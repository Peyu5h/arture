const CLOSES = /^[\p{Pe}\p{Terminal_Punctuation}…‥・]$/u;
const OPENS = /^[\p{Ps}¿¡]$/u;
const DOTS = /^[.,…‥]$/;
// which way these face depends on the language: „so“, “so”, »so«, « so »
const QUOTE = /^["'\p{Pi}\p{Pf}]$/u;
const STRAIGHT = /^["']$/;
const LEFT = /^\p{Pi}$/u;
const DASH = /^\p{Pd}$/u;
const WORD = /^[\p{L}\p{N}\p{Ps}¿¡]/u;

// says for each part of a text whether it stays on the row of the part before it: a mark that
// closes never starts a row and one that opens never ends one
export function held(parts: readonly string[]) {
  const at = (i: number) => parts[i] ?? "";
  const blank = (i: number) => !at(i).trim();
  // only marks from here to the next space
  const last: boolean[] = [];
  for (let i = parts.length; i >= 0; i--)
    last[i] = blank(i) || ((CLOSES.test(at(i)) || QUOTE.test(at(i))) && last[i + 1]!);

  const out = parts.map(() => false);
  // over the spaces between, as french has them
  const tie = (i: number, step: 1 | -1) => {
    let to = i + step;
    while (at(to) && blank(to)) to += step;
    if (at(to)) out.fill(true, Math.min(i, to) + 1, Math.max(i, to) + 1);
  };
  let opened = -1;
  parts.forEach((part, i) => {
    const quote = QUOTE.test(part);
    const apart = blank(i - 1);
    const word = WORD.test(at(i + 1));
    const faces = () => {
      if (apart) return !last[i] || LEFT.test(part);
      if (opened === i - 1) return !last[i];
      return word && (LEFT.test(part) || DASH.test(at(i - 1)));
    };
    if (OPENS.test(part) || (quote && faces())) {
      opened = i;
      tie(i, 1);
    } else if (quote || CLOSES.test(part)) {
      if (apart && (!last[i] || DOTS.test(part))) return;
      tie(i, -1);
      if (word && STRAIGHT.test(part)) tie(i, 1);
    }
  });
  return out;
}
