import { type Rect, readRef, refRect } from "../a1";
import { readInput } from "../input";
import { addressOf } from "../note";
import { type CheckSpec, colored, PALE, type RuleSpec } from "../specs";
import type { Batch } from "./batch-spec";
import type { Entry } from "./cells";
import type { SummarySpec } from "./summary";

const NOWHERE: Rect = { r0: 0, r1: 0, c0: 0, c1: 0 };

// a batch with its places read. what is wrong with it is known before anything is changed
export function planOf(q: Batch) {
  const bad: string[] = [];
  const area = (at: string): Rect => {
    const ref = readRef(at);
    if (!ref || ref.sheet !== undefined) bad.push(`not a place on a sheet: ${at}`);
    return ref ? refRect(ref) : NOWHERE;
  };
  const col = (name: string) => area(`${name}1`).c0;
  const lines = (at: string) => {
    const ref = readRef(at);
    const { a, b = a } = ref ?? {};
    const side = a?.c === undefined ? "rows" : "cols";
    const [from, to] = side === "rows" ? [a?.r, b?.r] : [a?.c, b?.c];
    const whole = a && (a.r === undefined || a.c === undefined);
    if (!whole || from === undefined || to === undefined) bad.push(`not rows or columns: ${at}`);
    return { side, from: from ?? 0, n: (to ?? 0) - (from ?? 0) + 1 } as const;
  };
  const { sort, table, filter, summary: s } = q;
  const plan = {
    insert: q.insert.map(lines),
    remove: q.remove.map(lines),
    clear: q.clear.map(area),
    writes: q.writes.map(({ at, rows }) => written(area(at), rows)),
    styles: q.styles.map(({ at, style }) => ({ at: area(at), style })),
    split: q.split.map(area),
    merge: q.merge.map(area),
    sort: sort && { at: area(sort.at), c: col(sort.by), down: sort.down ?? false },
    unrule: q.unrule.map(area),
    rules: q.rules.map((r) => ({ at: area(r.at), rule: ruleOf(r) })),
    checks: q.checks.map((k) => ({ at: area(k.at), check: checkOf(k, bad) })),
    notes: q.notes.map(({ at, text, link }) => {
      const { r0: r, c0: c } = area(at);
      const to = link && addressOf(link, true);
      if (link && !to) bad.push(`not an address: ${link}`);
      return {
        r,
        c,
        note: { ...(text !== undefined && { text }), ...(link !== undefined && { link: to }) },
      };
    }),
    table: table && { at: area(table.at), tone: table.tone },
    filter: filter && {
      ...filter,
      at: area(filter.at),
      by: filter.by ? col(filter.by) : undefined,
    },
    sizes: q.sizes.map(({ at, px }) => ({ ...lines(at), px })),
    hide: q.hide.map(lines),
    show: q.show.map(lines),
    charts: q.charts.map((c) => ({ ...c, range: area(c.at) })),
    summary: s && {
      at: area(s.at),
      spec: {
        how: s.how,
        per: s.per,
        rows: col(s.rows),
        cols: s.cols ? col(s.cols) : undefined,
        value: s.value ? col(s.value) : undefined,
      } satisfies SummarySpec,
    },
  };
  return { plan, bad };
}
export type Plan = ReturnType<typeof planOf>["plan"];

type Rows = Batch["writes"][number]["rows"];
function written({ r0, c0 }: Rect, rows: Rows) {
  const wide = Math.max(...rows.map((row) => row.length));
  const entries = rows.flatMap((row, r) =>
    row.flatMap((v, c): Entry[] => {
      if (v === null) return [];
      const text = typeof v === "boolean" ? String(v).toUpperCase() : String(v);
      return [{ r: r0 + r, c: c0 + c, text }];
    }),
  );
  const at = wide ? { r0, c0, r1: r0 + rows.length - 1, c1: c0 + wide - 1 } : null;
  return { at, entries };
}

const SCALE = ["#e5715c", "#fbe9cf", "#6ba964"];
const BAR = "#3464b5";
function ruleOf({ when, to, and, style, colors = [] }: Batch["rules"][number]): RuleSpec {
  if (when === "bars") return { kind: "bars", color: colors[0] ?? BAR };
  if (when === "scale") return { kind: "scale", colors: colors.length > 1 ? colors : SCALE };
  return { kind: "when", when, to, and, style: style ?? { fill: PALE[1] } };
}
function checkOf(k: Batch["checks"][number], bad: string[]): CheckSpec | null {
  if (k.take === "anything") return null;
  if (k.take === "tick") return { kind: "tick" };
  if (k.take === "list") {
    if (!k.options?.length) bad.push(`a list needs its options: ${k.at}`);
    return { kind: "list", options: colored(k.options ?? []) };
  }
  const limit = (v: number | string | undefined) => {
    const n = typeof v === "string" ? readInput(v).value : v;
    if (n === undefined || typeof n === "number") return n;
    bad.push(`not a limit: ${v}`);
  };
  const limits = { least: limit(k.least), most: limit(k.most) };
  return k.take === "date"
    ? { kind: "date", ...limits }
    : { kind: "number", ...limits, whole: k.whole };
}
