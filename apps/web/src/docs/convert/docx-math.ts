import {
  Math as Formula,
  type MathComponent,
  MathFraction,
  MathIntegral,
  MathRadical,
  MathRun,
  MathSubScript,
  MathSubSuperScript,
  MathSum,
  MathSuperScript,
} from "docx";
import katex from "katex";

type Tag = { name: string; kids: Tag[]; text: string };

const SIGNS: Record<string, string> = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&amp;": "&" };
const decode = (s: string) => s.replace(/&(?:lt|gt|quot|amp);/g, (m) => SIGNS[m]!);

// what katex writes is well formed, so a few lines read it where there is no page to do it
function read(xml: string) {
  const root: Tag = { name: "", kids: [], text: "" };
  const open = [root];
  for (const [, close, name, single, text] of xml.matchAll(/<(\/)?(\w+)[^>]*?(\/)?>|([^<]+)/g)) {
    const at = open.at(-1)!;
    if (text) at.text += decode(text);
    else if (close) open.pop();
    else {
      const tag = { name: name!, kids: [], text: "" };
      at.kids.push(tag);
      if (!single) open.push(tag);
    }
  }
  return root;
}

const find = (t: Tag, name: string): Tag | undefined =>
  t.name === name ? t : t.kids.map((k) => find(k, name)).find(Boolean);
const said = (t: Tag): string => t.text + t.kids.map(said).join("");

// what word has no shape for
class Strange extends Error {}

const BIG: Record<string, typeof MathSum | typeof MathIntegral> = {
  "∑": MathSum,
  "∫": MathIntegral,
};
const SKIP = new Set(["annotation", "mspace"]);

// a sum or an integral takes in what follows it
function row(tags: Tag[]): MathComponent[] {
  const out: MathComponent[] = [];
  for (const [i, t] of tags.entries()) {
    const Big = BIG[t.name === "mo" ? t.text : (t.kids[0]?.text ?? "")];
    if (!Big) {
      out.push(...parts(t));
      continue;
    }
    const [, a, b] = t.kids;
    const up = t.name === "msup" || t.name === "mover";
    const [sub, sup] = up ? [undefined, a] : [a, b];
    const children = row(tags.slice(i + 1));
    out.push(
      new Big({
        children,
        ...(sub && { subScript: parts(sub) }),
        ...(sup && { superScript: parts(sup) }),
      }),
    );
    return out;
  }
  return out;
}

function parts(t: Tag): MathComponent[] {
  if (SKIP.has(t.name)) return [];
  const [a, b, c] = t.kids;
  switch (t.name) {
    case "mi":
    case "mn":
    case "mo":
    case "mtext":
      // the sign for "applied to" has no shape and shows as a box
      return t.text === "\u2061" ? [] : [new MathRun(t.text)];
    case "mfrac":
      return [new MathFraction({ numerator: parts(a!), denominator: parts(b!) })];
    case "msqrt":
      return [new MathRadical({ children: row(t.kids) })];
    case "mroot":
      return [new MathRadical({ children: parts(a!), degree: parts(b!) })];
    case "msup":
    case "mover":
      return [new MathSuperScript({ children: parts(a!), superScript: parts(b!) })];
    case "msub":
    case "munder":
      return [new MathSubScript({ children: parts(a!), subScript: parts(b!) })];
    case "msubsup":
    case "munderover":
      return [
        new MathSubSuperScript({
          children: parts(a!),
          subScript: parts(b!),
          superScript: parts(c!),
        }),
      ];
    case "mtable":
      throw new Strange();
    default:
      return row(t.kids);
  }
}

// a formula word can edit, or what it is written as
export function wordFormula(tex: string) {
  try {
    const math = find(read(katex.renderToString(tex, { output: "mathml" })), "semantics");
    if (math && said(math)) return new Formula({ children: row(math.kids) });
  } catch (e) {
    if (!(e instanceof Strange || e instanceof katex.ParseError)) throw e;
  }
  return new Formula({ children: [new MathRun(tex)] });
}
