import { type Rect, readRef, refRect } from "../a1";
import { newId } from "../book";
import type { Sheet } from "../sheet";
import type { Check, CheckSpec, Marks, Rule, RuleSpec, When } from "../specs";
import { colorOf } from "./colors";
import { kid, kids, type Node, on } from "./xml";

const areas = (list = ""): Rect[] =>
  list.split(/\s+/).flatMap((name) => {
    const ref = name && readRef(name);
    return ref ? [refRect(ref)] : [];
  });

// the looks that rules put on cells
export const marksOf = (root: Node | undefined, theme: string[]): Marks[] =>
  kids(kid(kid(root, "styleSheet"), "dxfs"), "dxf").map((d) => {
    const font = kid(d, "font");
    const pattern = kid(kid(d, "fill"), "patternFill");
    const fill = colorOf(kid(pattern, "bgColor") ?? kid(pattern, "fgColor"), theme);
    const color = colorOf(kid(font, "color"), theme);
    return {
      ...(fill && { fill }),
      ...(color && color !== "#000000" && { color }),
      ...(on(kid(font, "b")) && { bold: true as const }),
      ...(on(kid(font, "i")) && { italic: true as const }),
      ...(on(kid(font, "strike")) && { strike: true as const }),
    };
  });

const OPERATORS: Record<string, When> = {
  greaterThan: "more",
  lessThan: "less",
  between: "between",
  equal: "is",
  notEqual: "isnt",
};
const TYPES: Record<string, When> = {
  containsText: "has",
  notContainsText: "hasnt",
  containsBlanks: "empty",
  notContainsBlanks: "full",
  duplicateValues: "same",
};

// a number, words in quotes or today; anything that has to be worked out is not kept
function literal(f: string | undefined): string | null {
  const text = f?.trim() ?? "";
  if (/^"(?:[^"]|"")*"$/.test(text)) return text.slice(1, -1).replaceAll('""', '"');
  if (/^-?\d+(?:\.\d+)?(?:E[+-]?\d+)?$/i.test(text)) return text;
  return /^TODAY\(\)(?:[+-]\d+)?$/i.test(text) ? text.toLowerCase() : null;
}

function ruleOf(n: Node, marks: readonly Marks[], theme: string[]): RuleSpec | null {
  const { type = "", operator = "", dxfId, rank, bottom, percent, aboveAverage, text } = n.at;
  const yes = (v?: string) => /^(1|true)$/.test(v ?? "");
  if (type === "colorScale") {
    const colors = kids(kid(n, "colorScale"), "color").flatMap((c) => colorOf(c, theme) ?? []);
    return colors.length > 1 ? { kind: "scale", colors: colors.slice(0, 3) } : null;
  }
  if (type === "dataBar") {
    const color = colorOf(kid(kid(n, "dataBar"), "color"), theme);
    return color ? { kind: "bars", color } : null;
  }
  const style = marks[Number(dxfId)];
  if (!style || !Object.keys(style).length) return null;
  const when = (w: When, more: { to?: string; and?: string } = {}): RuleSpec => ({
    kind: "when",
    when: w,
    ...more,
    style,
  });
  if (type === "cellIs") {
    const [to, and] = kids(n, "formula").map((f) => literal(f.text));
    const how = OPERATORS[operator];
    if (!how || to == null || (how === "between" && and == null)) return null;
    return when(how, { to, ...(and != null && { and }) });
  }
  if (type === "top10" && !yes(percent))
    return when(yes(bottom) ? "bottom" : "top", { to: rank ?? "10" });
  if (type === "aboveAverage")
    return when(/^(0|false)$/.test(aboveAverage ?? "") ? "below" : "above");
  const how = TYPES[type];
  if (!how) return null;
  return how === "has" || how === "hasnt" ? (text ? when(how, { to: text }) : null) : when(how);
}

// false when some of them could not be kept
export function rulesIn(sheet: Sheet, page: Node | undefined, marks: Marks[], theme: string[]) {
  let whole = true;
  for (const group of kids(page, "conditionalFormatting"))
    for (const n of kids(group, "cfRule")) {
      const rule = ruleOf(n, marks, theme);
      if (!rule) whole = false;
      else
        for (const b of areas(group.at.sqref))
          sheet
            .part<Rule>("rules")
            .set(newId(), { range: sheet.keep(b), order: Number(n.at.priority ?? 0), rule });
    }
  return whole;
}

function checkOf(n: Node): CheckSpec | null {
  const { type, operator = "between", errorStyle, showErrorMessage } = n.at;
  const [a, b] = ["formula1", "formula2"].map((k) => kid(n, k)?.text.trim());
  const strict =
    /^(1|true)$/.test(showErrorMessage ?? "") && !/^(warn|info)/.test(errorStyle ?? "");
  const free = strict ? {} : { free: true };
  if (type === "list") {
    const all = literal(a?.startsWith('"') ? a : undefined);
    if (all === null) return null;
    if (/^true,\s*false$/i.test(all)) return { kind: "tick" };
    const texts = [...new Set(all.split(",").map((t) => t.trim()))].filter(Boolean);
    return texts.length
      ? { kind: "list", options: texts.map((text) => ({ text })), ...free }
      : null;
  }
  if (type !== "whole" && type !== "decimal" && type !== "date") return null;
  const [x, y] = [Number(a), Number(b)];
  const limits =
    operator === "between"
      ? { least: x, most: y }
      : operator === "greaterThanOrEqual"
        ? { least: x }
        : operator === "lessThanOrEqual"
          ? { most: x }
          : type !== "decimal" && operator === "greaterThan"
            ? { least: x + 1 }
            : type !== "decimal" && operator === "lessThan"
              ? { most: x - 1 }
              : null;
  if (!limits || Object.values(limits).some(Number.isNaN)) return null;
  if (type === "date") return { kind: "date", ...limits, ...free };
  return { kind: "number", ...limits, ...(type === "whole" && { whole: true }), ...free };
}
export function checksIn(sheet: Sheet, page: Node | undefined) {
  let whole = true;
  for (const n of kids(kid(page, "dataValidations"), "dataValidation")) {
    const check = checkOf(n);
    if (!check) whole = false;
    else
      for (const b of areas(n.at.sqref))
        sheet.part<Check>("checks").set(newId(), { range: sheet.keep(b), check });
  }
  return whole;
}
