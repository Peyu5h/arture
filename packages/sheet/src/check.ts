import { readInput } from "./input";
import type { Result, Sheet } from "./sheet";
import type { CheckSpec } from "./specs";

type Value = Result | null | undefined;

// whether a value may stand in a cell with this check; an empty one always may
export function passes(check: CheckSpec, v: Value): boolean {
  if (v === undefined || v === null || v === "") return true;
  if (check.kind === "tick") return typeof v === "boolean";
  if (check.kind === "list")
    return check.options.some((o) => o.text.toLowerCase() === String(v).toLowerCase());
  if (typeof v !== "number") return false;
  if (check.kind === "number" && check.whole && !Number.isInteger(v)) return false;
  return v >= (check.least ?? -Infinity) && v <= (check.most ?? Infinity);
}

// why something cannot be typed there, or undefined when it can. formulas are told by what they
// come to, which nobody knows yet
export function refused(sheet: Sheet, r: number, c: number, text: string): CheckSpec | undefined {
  const check = sheet.checkAt(r, c);
  if (!check || ("free" in check && check.free)) return undefined;
  const { value } = readInput(text, sheet.style(r, c).format);
  if (typeof value === "object" && value !== null) return undefined;
  return passes(check, value) ? undefined : check;
}

export const optionAt = (sheet: Sheet, r: number, c: number) => {
  const check = sheet.checkAt(r, c);
  const v = String(sheet.value(r, c) ?? "").toLowerCase();
  return check?.kind === "list" ? check.options.find((o) => o.text.toLowerCase() === v) : undefined;
};
