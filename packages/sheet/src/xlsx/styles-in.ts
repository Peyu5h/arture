import { type Edge, SIDES, type Style } from "../style";
import { colorOf } from "./colors";
import { down, kid, kids, type Node, on } from "./xml";

const CODES: Record<number, string> = {
  1: "0",
  2: "0.00",
  3: "#,##0",
  4: "#,##0.00",
  9: "0%",
  10: "0.00%",
  11: "0.00E+00",
  5: '"$"#,##0',
  6: '"$"#,##0',
  7: '"$"#,##0.00',
  8: '"$"#,##0.00',
  12: "0.0",
  13: "0.00",
  14: "m/d/yyyy",
  15: "d-mmm-yy",
  16: "d-mmm",
  17: "mmm-yy",
  18: "h:mm AM/PM",
  19: "h:mm:ss AM/PM",
  20: "h:mm",
  21: "h:mm:ss",
  22: "m/d/yyyy h:mm",
  45: "mm:ss",
  37: "#,##0;(#,##0)",
  38: "#,##0;[Red](#,##0)",
  39: "#,##0.00;(#,##0.00)",
  40: "#,##0.00;[Red](#,##0.00)",
  41: "#,##0",
  42: '"$"#,##0',
  43: "#,##0.00",
  44: '"$"#,##0.00',
  46: "[h]:mm:ss",
  47: "mm:ss",
  48: "##0.0E+0",
  49: "@",
};
const LINES: Record<string, Edge["w"]> = {
  medium: "medium",
  mediumDashed: "medium",
  mediumDashDot: "medium",
  thick: "thick",
  double: "double",
  dotted: "dotted",
  dashed: "dotted",
  dashDot: "dotted",
};
const ACROSS = /^(left|center|right)$/;
// the size words have here when nothing is said
export const USUAL = 13;

// how each numbered look of a file is said here; plain ones are null
export function looksOf(root: Node | undefined, theme: string[]): (Style | null)[] {
  const sheet = kid(root, "styleSheet");
  const codes = new Map(
    kids(kid(sheet, "numFmts"), "numFmt").map((n) => [Number(n.at.numFmtId), n.at.formatCode!]),
  );
  const list = (name: string) => kid(sheet, name)?.kids ?? [];
  const [fonts, fills, borders, xfs] = ["fonts", "fills", "borders", "cellXfs"].map(list) as [
    Node[],
    Node[],
    Node[],
    Node[],
  ];
  const size = (f: Node | undefined) => Number(kid(f, "sz")?.at.val ?? 11);
  const base = size(fonts[Number(xfs[0]?.at.fontId ?? 0)]);
  // black words and lines are the usual ones, which also have to be seen in the dark
  const color = (n: Node | undefined) => {
    const c = colorOf(n, theme);
    return c === "#000000" ? undefined : c;
  };
  const edge = (n: Node | undefined): Edge | undefined => {
    if (!n?.at.style || n.at.style === "none") return undefined;
    const c = color(kid(n, "color"));
    return { w: LINES[n.at.style] ?? "thin", ...(c && { c }) };
  };
  return xfs.map((x) => {
    const font = fonts[Number(x.at.fontId ?? 0)];
    const fill = down(fills[Number(x.at.fillId ?? 0)], "patternFill");
    const lines = borders[Number(x.at.borderId ?? 0)];
    const place = kid(x, "alignment")?.at ?? {};
    const id = Number(x.at.numFmtId ?? 0);
    const format = codes.get(id) ?? CODES[id];
    const up = place.vertical;
    const px = Math.min(96, Math.max(6, Math.round((size(font) * USUAL) / base)));
    const s: Style = {
      ...(on(kid(font, "b")) && { bold: true }),
      ...(on(kid(font, "i")) && { italic: true }),
      ...(on(kid(font, "u")) && { underline: true }),
      ...(on(kid(font, "strike")) && { strike: true }),
      ...(px !== USUAL && { size: px }),
      ...(ACROSS.test(place.horizontal ?? "") && { align: place.horizontal as "left" }),
      ...(up && up !== "justify" && { valign: up === "center" ? "middle" : (up as "top") }),
      ...(/^(1|true)$/.test(place.wrapText ?? "") && { wrap: true }),
      ...(format && !/^general$/i.test(format) && { format: format.slice(0, 120) }),
    };
    if (s.valign && !/^(top|middle|bottom)$/.test(s.valign)) delete s.valign;
    const ink = color(kid(font, "color"));
    if (ink) s.color = ink;
    const back = fill?.at.patternType === "solid" && colorOf(kid(fill, "fgColor"), theme);
    if (back) s.fill = back;
    for (const side of SIDES) {
      const line = edge(kid(lines, side));
      if (line) s[side] = line;
    }
    return Object.keys(s).length ? s : null;
  });
}
