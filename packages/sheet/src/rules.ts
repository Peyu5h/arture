import { inside, type Rect } from "./a1";
import { serial } from "./dates";
import { readInput } from "./input";
import { isError, type Result, type Sheet } from "./sheet";
import type { Marks, Rule, RuleSpec } from "./specs";

type Placed = Rect & Rule & { id: string };
type WhenRule = Extract<RuleSpec, { kind: "when" }>;
// what a rule has to know of all its cells before it can tell about one
type Tally = {
  low: number;
  high: number;
  mean: number;
  numbers: number[];
  seen: Map<string, number>;
};

function tallyOf(sheet: Sheet, rule: Placed): Tally {
  const known = sheet.tallies.get(rule.id) as Tally | undefined;
  if (known) return known;
  const numbers: number[] = [];
  const seen = new Map<string, number>();
  const b = sheet.trimmed(rule);
  for (let r = b?.r0 ?? 0; b && r <= b.r1; r++)
    for (let c = b.c0; c <= b.c1; c++) {
      const v = sheet.value(r, c);
      if (typeof v === "number") numbers.push(v);
      const key = keyOf(v);
      if (key) seen.set(key, (seen.get(key) ?? 0) + 1);
    }
  numbers.sort((a, z) => a - z);
  const mean = numbers.reduce((n, v) => n + v, 0) / (numbers.length || 1);
  const tally = { low: numbers[0] ?? 0, high: numbers.at(-1) ?? 0, mean, numbers, seen };
  sheet.tallies.set(rule.id, tally);
  return tally;
}
const keyOf = (v: Result | null | undefined) =>
  v === null || v === undefined || v === "" || isError(v) ? "" : String(v).trim().toLowerCase();

const TODAY = /^=?\s*today(?:\(\))?\s*(?:([+-])\s*(\d+))?$/i;
// what a rule compares with: a number, a date, today and days from it, or words
export function comparand(text: string, now = new Date()): number | string {
  const t = TODAY.exec(text.trim());
  if (t) {
    const day = serial(now.getFullYear(), now.getMonth() + 1, now.getDate());
    return day + Number(t[2] ?? 0) * (t[1] === "-" ? -1 : 1);
  }
  const { value } = readInput(text.trim());
  return typeof value === "number" ? value : text.trim().toLowerCase();
}

function fits(
  sheet: Sheet,
  rule: Placed,
  { when, to = "", and = "" }: WhenRule,
  r: number,
  c: number,
) {
  const v = sheet.value(r, c);
  const key = keyOf(v);
  if (when === "empty") return v === undefined || v === "";
  if (when === "full") return key !== "";
  if (when === "same") return key !== "" && (tallyOf(sheet, rule).seen.get(key) ?? 0) > 1;
  if (when === "has" || when === "hasnt") {
    const has = sheet.text(r, c).toLowerCase().includes(to.trim().toLowerCase());
    return key !== "" && to.trim() !== "" && has === (when === "has");
  }
  const a = comparand(to);
  if (when === "is" || when === "isnt") {
    if (!key || to.trim() === "") return false;
    return (typeof a === "number" ? v === a : key === a) === (when === "is");
  }
  if (typeof v !== "number") return false;
  if (when === "above") return v > tallyOf(sheet, rule).mean;
  if (when === "below") return v < tallyOf(sheet, rule).mean;
  if (typeof a !== "number") return false;
  if (when === "more") return v > a;
  if (when === "less") return v < a;
  if (when === "between") {
    const b = comparand(and);
    return typeof b === "number" && v >= Math.min(a, b) && v <= Math.max(a, b);
  }
  const { numbers } = tallyOf(sheet, rule);
  const n = Math.max(1, Math.min(numbers.length, Math.round(a)));
  return when === "top" ? v >= numbers[numbers.length - n]! : v <= numbers[n - 1]!;
}

const part = (hex: string, i: number) => Number.parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
const mix = (a: string, b: string, t: number) =>
  `#${[0, 1, 2]
    .map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
// the colour a part of the way from the first to the last
export function between(colors: readonly string[], t: number) {
  const at = Math.min(1, Math.max(0, t)) * (colors.length - 1);
  const i = Math.min(colors.length - 2, Math.floor(at));
  return mix(colors[i]!, colors[i + 1]!, at - i);
}

// how far a bar reaches, as parts of the cell: numbers below zero go the other way
export type Bar = { from: number; to: number; color: string };
export type Painted = { style?: Marks; bar?: Bar };
const NONE: Painted = Object.freeze({});

// what the rules make of a cell. of two that say something about the same, the first wins
export function painted(sheet: Sheet, r: number, c: number, rules = sheet.rules): Painted {
  let out: Painted = NONE;
  for (const rule of rules) {
    if (!inside(rule, r, c)) continue;
    const { rule: spec } = rule;
    if (spec.kind === "when") {
      if (fits(sheet, rule, spec, r, c)) out = { ...out, style: { ...spec.style, ...out.style } };
      continue;
    }
    const v = sheet.value(r, c);
    if (typeof v !== "number") continue;
    const { low, high } = tallyOf(sheet, rule);
    if (spec.kind === "scale") {
      const fill = between(spec.colors, high > low ? (v - low) / (high - low) : 0.5);
      out = { ...out, style: { fill, ...out.style } };
    } else if (!out.bar) {
      const [least, most] = [Math.min(0, low), Math.max(0, high)];
      const at = (n: number) => (most > least ? (n - least) / (most - least) : 0);
      out = {
        ...out,
        bar: { from: at(Math.min(0, v)), to: at(Math.max(0, v)), color: spec.color },
      };
    }
  }
  return out;
}
