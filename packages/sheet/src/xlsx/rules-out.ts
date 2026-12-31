import { cellName, rectName } from "../a1";
import { comparand } from "../rules";
import type { Sheet } from "../sheet";
import type { CheckSpec, Marks, RuleSpec } from "../specs";
import { encoded } from "./xml";

const hex = (c: string) => `rgb="FF${c.slice(1).toUpperCase()}"`;
export function markOut({ fill, color, bold, italic, strike }: Marks) {
  const font = [
    bold && "<b/>",
    italic && "<i/>",
    strike && "<strike/>",
    color && `<color ${hex(color)}/>`,
  ];
  const some = font.filter(Boolean).join("");
  return `<dxf>${some && `<font>${some}</font>`}${fill ? `<fill><patternFill patternType="solid"><fgColor ${hex(fill)}/><bgColor ${hex(fill)}/></patternFill></fill>` : ""}</dxf>`;
}

const TODAY = /^=?\s*(today)(?:\(\))?\s*(?:([+-])\s*(\d+))?$/i;
const quoted = (text: string) => `"${text.replaceAll('"', '""')}"`;
// what a rule compares with, as excel writes it in a formula
function operand(text = "") {
  const t = TODAY.exec(text.trim());
  if (t) return `TODAY()${t[2] ? `${t[2]}${t[3]}` : ""}`;
  const v = comparand(text);
  return typeof v === "number" ? String(v) : quoted(text.trim());
}
const OPERATORS = {
  more: "greaterThan",
  less: "lessThan",
  between: "between",
  is: "equal",
  isnt: "notEqual",
} as const;

type When = Extract<RuleSpec, { kind: "when" }>;
function whenOut({ when, to = "", and }: When, corner: string) {
  const f = (text: string) => `<formula>${encoded(text)}</formula>`;
  if (when in OPERATORS)
    return [
      `type="cellIs" operator="${OPERATORS[when as keyof typeof OPERATORS]}"`,
      f(operand(to)) + (when === "between" ? f(operand(and)) : ""),
    ];
  if (when === "has" || when === "hasnt") {
    const found = `ISERROR(SEARCH(${quoted(to.trim())},${corner}))`;
    const kind = when === "has" ? "containsText" : "notContainsText";
    const operator = when === "has" ? "containsText" : "notContains";
    return [
      `type="${kind}" operator="${operator}" text="${encoded(to.trim())}"`,
      f(when === "has" ? `NOT(${found})` : found),
    ];
  }
  if (when === "empty") return ['type="containsBlanks"', f(`LEN(TRIM(${corner}))=0`)];
  if (when === "full") return ['type="notContainsBlanks"', f(`LEN(TRIM(${corner}))>0`)];
  if (when === "same") return ['type="duplicateValues"', ""];
  if (when === "above" || when === "below")
    return [`type="aboveAverage"${when === "below" ? ' aboveAverage="0"' : ""}`, ""];
  const n = Math.max(1, Math.min(1000, Math.round(Number(comparand(to))) || 10));
  return [`type="top10" rank="${n}"${when === "bottom" ? ' bottom="1"' : ""}`, ""];
}

const LOW = '<cfvo type="min"/>';
const HIGH = '<cfvo type="max"/>';
const MIDDLE = '<cfvo type="percent" val="50"/>';
export function rulesOut(sheet: Sheet, mark: (m: Marks) => number) {
  return sheet.rules
    .map((r, i) => {
      const { rule } = r;
      const by = `priority="${i + 1}"`;
      const area = (inner: string) =>
        `<conditionalFormatting sqref="${rectName(r)}">${inner}</conditionalFormatting>`;
      if (rule.kind === "scale") {
        const marks = rule.colors.length === 3 ? LOW + MIDDLE + HIGH : LOW + HIGH;
        const colors = rule.colors.map((c) => `<color ${hex(c)}/>`).join("");
        return area(
          `<cfRule type="colorScale" ${by}><colorScale>${marks}${colors}</colorScale></cfRule>`,
        );
      }
      if (rule.kind === "bars")
        return area(
          `<cfRule type="dataBar" ${by}><dataBar>${LOW}${HIGH}<color ${hex(rule.color)}/></dataBar></cfRule>`,
        );
      const [about, formulas] = whenOut(rule, cellName({ r: r.r0, c: r.c0 }));
      const inner = formulas ? `>${formulas}</cfRule>` : "/>";
      return area(`<cfRule ${about} dxfId="${mark(rule.style)}" ${by}${inner}`);
    })
    .join("");
}

// a list is written into the cell rule itself, which holds 255 letters
const LONGEST = 255;
function checkOut(check: CheckSpec) {
  const f = (n: number, v: string | number) => `<formula${n}>${encoded(String(v))}</formula${n}>`;
  if (check.kind === "tick") return ['type="list"', f(1, '"TRUE,FALSE"')] as const;
  if (check.kind === "list") {
    const all = check.options.map((o) => o.text.replaceAll(",", " ")).join(",");
    return all.length <= LONGEST ? (['type="list"', f(1, quoted(all))] as const) : null;
  }
  const { least, most } = check;
  if (least === undefined && most === undefined) return null;
  const type = check.kind === "date" ? "date" : check.whole ? "whole" : "decimal";
  const [operator, inner] =
    least !== undefined && most !== undefined
      ? ["between", f(1, least) + f(2, most)]
      : least !== undefined
        ? ["greaterThanOrEqual", f(1, least)]
        : ["lessThanOrEqual", f(1, most!)];
  return [`type="${type}" operator="${operator}"`, inner] as const;
}
export function checksOut(sheet: Sheet) {
  const all = sheet.checks.flatMap((k) => {
    const out = checkOut(k.check);
    if (!out) return [];
    const strict = "free" in k.check && k.check.free ? ' errorStyle="warning"' : "";
    return `<dataValidation ${out[0]}${strict} allowBlank="1" showErrorMessage="1" sqref="${rectName(k)}">${out[1]}</dataValidation>`;
  });
  return all.length
    ? `<dataValidations count="${all.length}">${all.join("")}</dataValidations>`
    : "";
}
