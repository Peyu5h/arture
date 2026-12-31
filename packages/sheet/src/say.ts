import { written } from "./number";
import { type CheckSpec, type RuleSpec, WHENS } from "./specs";
import { FORMATS } from "./style";

const day = (n: number) => written(n, FORMATS.date).text;

// what a cell takes, in words
export function sayCheck(check: CheckSpec): string {
  if (check.kind === "tick") return "A box to tick";
  if (check.kind === "list") {
    const names = check.options.map((o) => o.text);
    return names.length > 4
      ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`
      : names.join(", ");
  }
  const { least, most } = check;
  const show = check.kind === "date" ? day : String;
  const what = check.kind === "date" ? "A date" : check.whole ? "A whole number" : "A number";
  if (least !== undefined && most !== undefined)
    return `${what} from ${show(least)} to ${show(most)}`;
  if (least !== undefined) return `${what} from ${show(least)} on`;
  return most !== undefined ? `${what} up to ${show(most)}` : what;
}

export function sayRule(rule: RuleSpec): string {
  if (rule.kind === "scale") return "Colour scale";
  if (rule.kind === "bars") return "Bars";
  const { when, to = "", and = "" } = rule;
  if (when === "top" || when === "bottom") return `${when === "top" ? "Highest" : "Lowest"} ${to}`;
  const said = WHENS[when];
  return [`${said[0]!.toUpperCase()}${said.slice(1)}`, to, and && `and ${and}`]
    .filter(Boolean)
    .join(" ");
}
