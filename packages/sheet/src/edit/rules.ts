import * as Y from "yjs";
import { meet, type Rect } from "../a1";
import { type Book, newId } from "../book";
import type { Sheet } from "../sheet";
import type { Check, CheckSpec, Rule, RuleSpec } from "../specs";

// a sheet from before there were such things gets a map for them
function mapOf<T>(sheet: Sheet, name: "rules" | "checks"): Y.Map<T> {
  if (!sheet.part(name)) sheet.y.set(name, new Y.Map());
  return sheet.part<T>(name);
}

// a new one goes in front, as it is the one somebody is thinking of
export function addRule(book: Book, sheet: Sheet, b: Rect, rule: RuleSpec): string {
  const id = newId();
  const order = (sheet.rules[0]?.order ?? 1) - 1;
  book.edit(() => mapOf<Rule>(sheet, "rules").set(id, { range: sheet.keep(b), order, rule }));
  return id;
}
// `as` joins edits in a row, like the letters of a number
export function changeRule(
  book: Book,
  sheet: Sheet,
  id: string,
  next: { rule?: RuleSpec; at?: Rect },
  as?: string,
) {
  const old = sheet.part<Rule>("rules")?.get(id);
  if (!old) return;
  const range = next.at ? sheet.keep(next.at) : old.range;
  const now = { ...old, range, rule: next.rule ?? old.rule };
  book.edit(() => sheet.part<Rule>("rules").set(id, now), as && `${id} ${as}`);
}
export const dropRule = (book: Book, sheet: Sheet, id: string) =>
  book.edit(() => sheet.part<Rule>("rules")?.delete(id));
// one place up or down among the others
export function moveRule(book: Book, sheet: Sheet, id: string, by: 1 | -1) {
  const ids = sheet.rules.map((r) => r.id);
  const i = ids.indexOf(id);
  const other = ids[i + by];
  if (i < 0 || !other) return;
  [ids[i], ids[i + by]] = [other, id];
  book.edit(() => {
    const map = sheet.part<Rule>("rules");
    ids.forEach((x, order) => {
      map.set(x, { ...map.get(x)!, order });
    });
  });
}
export function clearRules(book: Book, sheet: Sheet, b: Rect) {
  book.edit(() => {
    for (const r of sheet.rules) if (meet(r, b)) cut<Rule>(sheet, "rules", r, b);
  });
}

// what is left of an area when another one is taken out of it
export function without(a: Rect, b: Rect): Rect[] {
  if (!meet(a, b)) return [a];
  const [r0, r1] = [Math.max(a.r0, b.r0), Math.min(a.r1, b.r1)];
  return [
    { ...a, r1: b.r0 - 1 },
    { ...a, r0: b.r1 + 1 },
    { ...a, r0, r1, c1: b.c0 - 1 },
    { ...a, r0, r1, c0: b.c1 + 1 },
  ].filter((x) => x.r1 >= x.r0 && x.c1 >= x.c0);
}
function cut<T extends { range: string }>(
  sheet: Sheet,
  name: "rules" | "checks",
  { id, ...at }: Rect & { id: string },
  b: Rect,
) {
  const map = sheet.part<T>(name);
  const old = map.get(id)!;
  map.delete(id);
  for (const rest of without(at, b)) map.set(newId(), { ...old, range: sheet.keep(rest) });
}

// what may stand in some cells; null lets anything in again
export function setCheck(book: Book, sheet: Sheet, b: Rect, check: CheckSpec | null) {
  book.edit(() => {
    for (const k of sheet.checks) if (meet(k, b)) cut<Check>(sheet, "checks", k, b);
    if (check) mapOf<Check>(sheet, "checks").set(newId(), { range: sheet.keep(b), check });
  });
}
