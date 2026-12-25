import { type Sheet, said } from "./sheet";
import type { FilterRule } from "./specs";

function passes(sheet: Sheet, r: number, c: number, { not, test }: FilterRule): boolean {
  const v = sheet.value(r, c);
  const text = said(v, sheet.style(r, c).format).text;
  if (not?.includes(text)) return false;
  if (!test) return true;
  const to = test.to.trim();
  const has = text.toLowerCase().includes(to.toLowerCase());
  if (test.how === "empty") return text === "";
  if (test.how === "full") return text !== "";
  if (test.how === "has") return has;
  if (test.how === "hasnt") return !has;
  const n = Number(to.replace(/[,$€£¥₹%]/g, "")) / (to.endsWith("%") ? 100 : 1);
  if (typeof v !== "number" || Number.isNaN(n)) return false;
  return test.how === "more" ? v > n : v < n;
}

// rows the filter of a sheet hides; its first row holds the names and always stays
export function leftOut(sheet: Sheet, but?: string): Set<number> {
  const out = new Set<number>();
  const f = sheet.filter;
  if (!f) return out;
  const rules = Object.entries(f.by).flatMap(([id, rule]) => {
    const c = sheet.cols.index(id);
    return c < 0 || id === but ? [] : [[c, rule] as const];
  });
  const end = Math.min(f.r1, sheet.used.rows - 1);
  if (rules.length)
    for (let r = f.r0 + 1; r <= end; r++)
      if (!rules.every(([c, rule]) => passes(sheet, r, c, rule))) out.add(r);
  return out;
}

// what can be ticked for one column: its different values among the rows the others leave
export function choices(sheet: Sheet, c: number, most = 1000): string[] {
  const f = sheet.filter;
  if (!f) return [];
  const gone = leftOut(sheet, sheet.cols.id(c));
  const seen = new Set<string>();
  const end = Math.min(f.r1, sheet.used.rows - 1);
  for (let r = f.r0 + 1; r <= end && seen.size < most; r++)
    if (!gone.has(r)) seen.add(sheet.text(r, c));
  const order = new Intl.Collator("en", { numeric: true });
  return [...seen].sort(order.compare);
}
