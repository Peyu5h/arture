import type { Marks } from "../specs";
import type { Edge, SIDES, Style } from "../style";
import { markOut } from "./rules-out";
import { USUAL } from "./styles-in";
import { encoded, HEAD } from "./xml";

const hex = (c: string) => `rgb="FF${c.slice(1).toUpperCase()}"`;

// gives every look a number, and writes the list of them at the end
export class Looks {
  private lists = { fonts: [] as string[], fills: [] as string[], borders: [] as string[] };
  private formats: string[] = [];
  private xfs: string[] = [];
  private known = new Map<string, number>();
  private seen = new WeakMap<Style, number>();

  // what rules put on cells
  private marks: string[] = [];
  mark = (m: Marks) => {
    const xml = markOut(m);
    const i = this.marks.indexOf(xml);
    return i < 0 ? this.marks.push(xml) - 1 : i;
  };

  constructor() {
    this.of({});
    // the second fill is always this one
    this.lists.fills.push('<fill><patternFill patternType="gray125"/></fill>');
  }

  of(s: Style): number {
    const had = this.seen.get(s);
    if (had !== undefined) return had;
    const key = JSON.stringify(Object.entries(s).sort());
    let n = this.known.get(key);
    if (n === undefined) {
      n = this.xfs.push(this.xf(s)) - 1;
      this.known.set(key, n);
    }
    this.seen.set(s, n);
    return n;
  }

  private at(list: keyof Looks["lists"], xml: string) {
    const all = this.lists[list];
    const i = all.indexOf(xml);
    return i < 0 ? all.push(xml) - 1 : i;
  }

  private xf(s: Style): string {
    const size = Math.round((((s.size ?? USUAL) * 11) / USUAL) * 2) / 2;
    const marks = [
      s.bold && "<b/>",
      s.italic && "<i/>",
      s.strike && "<strike/>",
      s.underline && "<u/>",
    ];
    const color = s.color ? `<color ${hex(s.color)}/>` : "";
    const font = `<font>${marks.filter(Boolean).join("")}<sz val="${size}"/>${color}<name val="Calibri"/><family val="2"/></font>`;
    const fill = s.fill
      ? `<fill><patternFill patternType="solid"><fgColor ${hex(s.fill)}/><bgColor indexed="64"/></patternFill></fill>`
      : '<fill><patternFill patternType="none"/></fill>';
    const edge = (side: string, e: Edge | undefined) =>
      e
        ? `<${side} style="${e.w}"><color ${e.c ? hex(e.c) : 'auto="1"'}/></${side}>`
        : `<${side}/>`;
    const sides = [
      "left",
      "right",
      "top",
      "bottom",
    ] as const satisfies readonly (typeof SIDES)[number][];
    const border = `<border>${sides.map((x) => edge(x, s[x])).join("")}<diagonal/></border>`;
    let format = 0;
    if (s.format) {
      const i = this.formats.indexOf(s.format);
      format = 164 + (i < 0 ? this.formats.push(s.format) - 1 : i);
    }
    const place = [
      s.align && `horizontal="${s.align}"`,
      s.valign && `vertical="${s.valign === "middle" ? "center" : s.valign}"`,
      s.wrap && 'wrapText="1"',
    ].filter(Boolean);
    const [f, b, l] = [this.at("fonts", font), this.at("fills", fill), this.at("borders", border)];
    return (
      `<xf numFmtId="${format}" fontId="${f}" fillId="${b}" borderId="${l}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"` +
      (place.length ? ` applyAlignment="1"><alignment ${place.join(" ")}/></xf>` : "/>")
    );
  }

  xml(): string {
    const list = (name: string, all: string[]) =>
      `<${name} count="${all.length}">${all.join("")}</${name}>`;
    const { fonts, fills, borders } = this.lists;
    const codes = this.formats.map(
      (c, i) => `<numFmt numFmtId="${164 + i}" formatCode="${encoded(c)}"/>`,
    );
    return (
      `${HEAD}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      (codes.length ? list("numFmts", codes) : "") +
      list("fonts", fonts) +
      list("fills", fills) +
      list("borders", borders) +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      list("cellXfs", this.xfs) +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      (this.marks.length ? list("dxfs", this.marks) : "") +
      "</styleSheet>"
    );
  }
}
