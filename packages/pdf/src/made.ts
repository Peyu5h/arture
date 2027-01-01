import { PDFDocument, rgb, StandardFonts } from "@cantoo/pdf-lib";
import { INK, LINE, type More, Sheets, SIDE, SOFT } from "./sheets";

// something to fill in: a label over a box. several stand beside each other, as wide as they say
export type Ask = string | ({ label: string; w?: number } & More);
export type Block =
  | { title: string; under?: string }
  | { part: string }
  | { text: string; small?: boolean }
  | { clauses: [head: string, text: string][] }
  | { ask: Ask[] }
  | { tick: string[]; cols?: number }
  | { one: string; of: string[] }
  | { table: string[]; widths?: number[]; rows: number | string[][] }
  | { sign: string[] }
  | { ruled: "lines" | "dots" | "grid" }
  // in the middle of a line, in a serif
  | { middle: string; size: number; italic?: boolean }
  | { gap: number }
  | "page";
export type Spec = {
  title: string;
  size?: [w: number, h: number];
  // a line round the whole page
  frame?: boolean;
  blocks: Block[];
};

class Maker extends Sheets {
  asks(row: Ask[]) {
    const all: Exclude<Ask, string>[] = row.map((a) => (typeof a === "string" ? { label: a } : a));
    const gap = 12;
    const parts = all.reduce((n, a) => n + (a.w ?? 1), 0);
    const tall = Math.max(...all.map((a) => (a.big ? 38 : 20) + ((a.lines ?? 1) - 1) * 15));
    this.room(tall + 24);
    let x = SIDE;
    for (const a of all) {
      const w = ((this.width - gap * (all.length - 1)) * (a.w ?? 1)) / parts;
      this.write(a.label, x, this.fonts.plain, 8, SOFT);
      this.field(a.label, x, this.y - 12 - tall, w, tall, a);
      x += w + gap;
    }
    this.y -= tall + 24;
  }
  ticks(all: string[], cols: number) {
    const w = this.width / cols;
    for (let i = 0; i < all.length; i += cols) {
      const row = all.slice(i, i + cols).map((t) => this.lines(t, this.fonts.plain, 10, w - 30));
      const h = Math.max(...row.map((r) => r.length)) * 14 + 5;
      this.room(h);
      row.forEach((lines, c) => {
        this.box(all[i + c]!, SIDE + c * w, this.y - 11);
        lines.forEach((l, n) => {
          this.write(l, SIDE + c * w + 19, this.fonts.plain, 10, INK, this.y - n * 14);
        });
      });
      this.y -= h;
    }
    this.y -= 6;
  }
  choice(name: string, of: string[]) {
    this.room(20);
    const group = this.doc.getForm().createRadioGroup(this.name(name));
    this.write(name, SIDE, this.fonts.plain, 10);
    const w = 52;
    let x = SIDE + this.width - w * of.length;
    for (const o of of) {
      group.addOptionToPage(o, this.page, {
        x,
        y: this.y - 11,
        width: 11,
        height: 11,
        borderWidth: 0.8,
        borderColor: SOFT,
        backgroundColor: rgb(1, 1, 1),
      });
      this.write(o, x + 16, this.fonts.plain, 9, SOFT);
      x += w;
    }
    this.y -= 20;
    this.rule(this.y + 4);
    this.y -= 4;
  }
  table(heads: string[], rows: number | string[][], widths = heads.map(() => 1)) {
    const all = widths.reduce((a, b) => a + b, 0);
    const w = widths.map((n) => (this.width * n) / all);
    const head = () => {
      let x = SIDE;
      heads.forEach((h, i) => {
        this.write(h, x, this.fonts.bold, 8.5, SOFT);
        x += w[i]!;
      });
      this.y -= 15;
      this.rule(this.y, SIDE, this.width, INK);
      this.y -= 3;
    };
    this.room(60);
    head();
    for (let r = 0; r < (typeof rows === "number" ? rows : rows.length); r++) {
      if (this.y - 22 < SIDE - 12) {
        this.turn();
        head();
      }
      let x = SIDE;
      const words = typeof rows === "number" ? [] : rows[r]!;
      heads.forEach((h, i) => {
        const text = words[i];
        if (text === "[]") this.box(`${words[0] || h} ${h}`, x + 4, this.y - 15);
        else if (text) this.write(text, x, this.fonts.plain, 10, INK, this.y - 5);
        else this.field(`${h} ${r + 1}`, x, this.y - 20, w[i]! - 6, 18);
        x += w[i]!;
      });
      this.y -= 22;
    }
    this.y -= 10;
  }
  signs(who: string[]) {
    this.room(64);
    this.y -= 38;
    const gap = 24;
    const w = (this.width - gap * (who.length - 1)) / who.length;
    who.forEach((name, i) => {
      const x = SIDE + i * (w + gap);
      this.rule(this.y, x, w, INK);
      this.write(name, x, this.fonts.plain, 8, SOFT, this.y - 5);
    });
    this.y -= 34;
  }
  ruled(kind: "lines" | "dots" | "grid") {
    const end = SIDE - 16;
    const step = kind === "lines" ? 22 : 14.17;
    const [x0, x1] = [SIDE, SIDE + this.width];
    for (let y = this.y; y > end; y -= step) {
      if (kind !== "dots") this.rule(y);
      else
        for (let x = x0; x <= x1; x += step) this.page.drawCircle({ x, y, size: 0.6, color: SOFT });
    }
    if (kind === "grid")
      for (let x = x0; x <= x1 + 0.1; x += step)
        this.page.drawLine({
          start: { x, y: this.y },
          end: { x, y: end },
          thickness: 0.5,
          color: LINE,
        });
    this.y = end;
  }

  put(b: Block) {
    const { plain, bold, serif, italic } = this.fonts;
    if (b === "page") this.turn();
    else if ("title" in b) {
      this.paragraph(b.title, { size: 24, font: bold });
      this.y += 4;
      if (b.under) this.paragraph(b.under, { color: SOFT });
      this.y -= 12;
    } else if ("part" in b) {
      this.room(70);
      this.y -= 8;
      this.rule(this.y, SIDE, this.width, INK);
      this.y -= 9;
      this.write(b.part, SIDE, bold, 11.5);
      this.y -= 27;
    } else if ("text" in b) {
      this.paragraph(b.text, b.small ? { size: 8.5, color: SOFT } : {});
      this.y -= 8;
    } else if ("clauses" in b)
      b.clauses.forEach(([head, text], i) => {
        this.room(50);
        this.write(`${i + 1}`, SIDE, bold, 10);
        this.paragraph(head, { font: bold, x: SIDE + 22 });
        this.paragraph(text, { x: SIDE + 22 });
        this.y -= 7;
      });
    else if ("ask" in b) this.asks(b.ask);
    else if ("tick" in b) this.ticks(b.tick, b.cols ?? 1);
    else if ("one" in b) this.choice(b.one, b.of);
    else if ("table" in b) this.table(b.table, b.rows, b.widths);
    else if ("sign" in b) this.signs(b.sign);
    else if ("ruled" in b) this.ruled(b.ruled);
    else if ("middle" in b) {
      const font = b.italic ? italic : b.size > 11 ? serif : plain;
      const w = font.widthOfTextAtSize(b.middle, b.size);
      this.write(b.middle, SIDE + (this.width - w) / 2, font, b.size);
      this.y -= b.size * 1.4;
    } else this.y -= b.gap;
  }
}

// a file to begin from, with fields that can be filled in
export async function made(spec: Spec): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(spec.title);
  const fonts = {
    plain: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    serif: await doc.embedFont(StandardFonts.TimesRoman),
    italic: await doc.embedFont(StandardFonts.TimesRomanItalic),
  };
  const m = new Maker(doc, spec, fonts);
  for (const b of spec.blocks) m.put(b);
  return doc.save();
}
