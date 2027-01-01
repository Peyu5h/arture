import {
  type Book,
  colName,
  isFormula,
  type Rect,
  readRef,
  rectName,
  refRect,
  type Sheet,
  sayCheck,
  sayRule,
} from "@arture/sheet";

// what is on screen when somebody asks
export type Here = { sheet: string; chosen: Rect };

// what fits beside a request: a whole small table, the top of a long one
const [ROWS, COLS] = [40, 26];
// of the sheets that are not open, enough to know what is in them
const PEEK = 6;
const MOST = 300;
const LONG = 80;
const EXTRAS = 40;

const short = (t: string) => (t.length > LONG ? `${t.slice(0, LONG - 3)}...` : t);
// a cell as the model reads it: a formula with what it comes to
function cell(s: Sheet, r: number, c: number) {
  const v = s.content(r, c);
  const text = short(
    s
      .text(r, c)
      .replace(/\s*\n\s*/g, " / ")
      .replaceAll("|", "¦"),
  );
  if (!isFormula(v)) return text;
  return `${short(s.input(r, c))} is ${s.value(r, c) === null ? "not worked out yet" : text}`;
}

// the rows of an area, one line each: 3: Rent | 900
export function lines(s: Sheet, b: Rect, rows: number) {
  const some = s.trimmed(b);
  if (!some) return [];
  const last = Math.min(some.r1, some.r0 + rows - 1);
  const wide = Math.min(some.c1, some.c0 + COLS - 1);
  const out = [`   ${range(some.c0, wide).map(colName).join(" | ")}`];
  for (const r of range(some.r0, last)) {
    const own = range(some.c0, wide).map((c) => cell(s, r, c));
    if (own.some(Boolean)) out.push(`${r + 1}: ${own.join(" | ").replace(/[ |]+$/, "")}`);
  }
  const more = [
    some.r1 > last && `${some.r1 - last} more rows`,
    some.c1 > wide && `columns ${colName(wide + 1)} to ${colName(some.c1)}`,
  ].filter(Boolean);
  if (more.length) out.push(`not shown: ${more.join(" and ")}; read_sheet shows them`);
  return out;
}
const range = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

function about(s: Sheet, open: boolean) {
  const { rows, cols } = s.used;
  const size = rows ? `, ${rectName({ r0: 0, c0: 0, r1: rows - 1, c1: cols - 1 })}` : ", empty";
  const kept = s.frozen.r ? `, first ${s.frozen.r} rows stay in view` : "";
  return `sheet ${JSON.stringify(s.name)}${open ? " (open)" : ""}${size}${kept}`;
}
function extras(s: Sheet) {
  const said = (what: string, b: Rect, text = "") =>
    `${what} on ${rectName(b)}${text && `: ${text}`}`;
  const placed = s.charts.flatMap((c) => {
    const b = s.rect(c.range);
    return b ? [`chart: ${c.type} of ${rectName(b)} ${JSON.stringify(c.title)}`] : [];
  });
  const over = [
    ...s.tables.map((t) => said("table look", t, t.tone)),
    ...s.merges.map((m) => said("merged", m)),
    ...s.rules.map((r) => said("rule", r, sayRule(r.rule))),
    ...s.checks.map((k) => said("only this may stand", k, sayCheck(k.check))),
    ...s.notes.map(({ r, c, text, link }) =>
      said("note", { r0: r, r1: r, c0: c, c1: c }, short([text, link].filter(Boolean).join(" "))),
    ),
    ...(s.filter ? [said("filter", s.filter)] : []),
  ];
  return [...placed, ...over.slice(0, EXTRAS)];
}

const whole = (s: Sheet): Rect => ({ r0: 0, c0: 0, r1: s.rows.count - 1, c1: s.cols.count - 1 });
// the workbook in plain lines, the open sheet first
export function outline(book: Book, here: Here): string {
  const shown = book.sheets.filter((s) => !s.hidden);
  const open = shown.filter((s) => s.id === here.sheet);
  const others = shown.filter((s) => s.id !== here.sheet);
  return [
    ...open.flatMap((s) => [
      about(s, true),
      `chosen: ${rectName(here.chosen)}`,
      ...lines(s, whole(s), ROWS),
      ...extras(s),
    ]),
    ...others.flatMap((s) => [about(s, false), ...lines(s, whole(s), PEEK), ...extras(s)]),
  ].join("\n");
}

// more of one sheet, as much as is asked for
export function readPart(book: Book, name: string | undefined, at: string | undefined) {
  const id = name === undefined ? book.sheets[0]?.id : book.idOf(name);
  const s = id && book.sheet(id);
  if (!s) return { ok: false as const, error: `there is no sheet named ${name}` };
  const ref = at === undefined ? undefined : readRef(at);
  if (ref === null || ref?.sheet !== undefined)
    return { ok: false as const, error: `not a place on a sheet: ${at}` };
  const text = [about(s, false), ...lines(s, ref ? refRect(ref) : whole(s), MOST), ...extras(s)];
  return { ok: true as const, sheet: text.join("\n") };
}
