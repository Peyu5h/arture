import { type PDFDocument, type PDFFont, type PDFPage, rgb, TextAlignment } from "@cantoo/pdf-lib";

const A4: [number, number] = [595.28, 841.89];
export const SIDE = 56;
export const INK = rgb(0.11, 0.11, 0.1);
export const SOFT = rgb(0.42, 0.41, 0.38);
export const LINE = rgb(0.78, 0.76, 0.71);
const WHITE = rgb(1, 1, 1);
const FIELD = rgb(0.965, 0.957, 0.933);

export type More = { lines?: number; options?: string[]; value?: string; big?: boolean };

// puts plain things on pages, from the top down
export class Sheets {
  page!: PDFPage;
  y = 0;
  private names = new Set<string>();
  constructor(
    readonly doc: PDFDocument,
    readonly look: { size?: [number, number] | undefined; frame?: boolean | undefined },
    readonly fonts: Record<"plain" | "bold" | "serif" | "italic", PDFFont>,
  ) {
    this.turn();
  }
  get width() {
    return this.page.getWidth() - SIDE * 2;
  }
  turn() {
    this.page = this.doc.addPage(this.look.size ?? A4);
    const { width, height } = this.page.getSize();
    this.y = height - SIDE;
    if (!this.look.frame) return;
    for (const d of [22, 27])
      this.page.drawRectangle({
        x: d,
        y: d,
        width: width - d * 2,
        height: height - d * 2,
        borderColor: d === 22 ? INK : LINE,
        borderWidth: d === 22 ? 1.2 : 0.6,
      });
  }
  // what does not fit any more begins the next page
  room(h: number) {
    if (this.y - h < SIDE - 12) this.turn();
  }
  // every field of a form needs a name of its own, and a full stop in one means a field inside it
  name(said: string) {
    const label = said.replaceAll(".", "").trim() || "Field";
    let name = label;
    for (let n = 2; this.names.has(name); n++) name = `${label} ${n}`;
    this.names.add(name);
    return name;
  }

  lines(text: string, font: PDFFont, size: number, width: number) {
    const out: string[] = [];
    for (const part of text.split("\n")) {
      let line = "";
      for (const word of part.split(" ")) {
        const more = line ? `${line} ${word}` : word;
        if (line && font.widthOfTextAtSize(more, size) > width) {
          out.push(line);
          line = word;
        } else line = more;
      }
      out.push(line);
    }
    return out;
  }
  write(text: string, x: number, font: PDFFont, size: number, color = INK, y = this.y) {
    this.page.drawText(text, { x, y: y - size, size, font, color });
  }
  paragraph(text: string, { size = 10, font = this.fonts.plain, color = INK, x = SIDE } = {}) {
    const step = size * 1.5;
    for (const line of this.lines(text, font, size, this.width + SIDE - x)) {
      this.room(step);
      this.write(line, x, font, size, color);
      this.y -= step;
    }
  }
  rule(y: number, x = SIDE, w = this.width, color = LINE) {
    this.page.drawLine({ start: { x, y }, end: { x: x + w, y }, thickness: 0.7, color });
  }

  field(name: string, x: number, y: number, w: number, h: number, more: More = {}) {
    const form = this.doc.getForm();
    const at = {
      x,
      y,
      width: w,
      height: h,
      borderWidth: 0,
      backgroundColor: FIELD,
      font: this.fonts.plain,
    };
    if (more.options) {
      const list = form.createDropdown(this.name(name));
      list.addOptions(more.options);
      list.addToPage(this.page, at);
      list.setFontSize(10);
    } else {
      const text = form.createTextField(this.name(name));
      if ((more.lines ?? 1) > 1) text.enableMultiline();
      if (more.value) text.setText(more.value);
      const font = more.big ? this.fonts.serif : this.fonts.plain;
      if (more.big) text.setAlignment(TextAlignment.Center);
      text.addToPage(this.page, { ...at, font });
      text.setFontSize(more.big ? 24 : 10);
      text.updateAppearances(font);
    }
    this.rule(y, x, w);
  }
  box(name: string, x: number, y: number) {
    const tick = this.doc.getForm().createCheckBox(this.name(name));
    tick.addToPage(this.page, {
      x,
      y,
      width: 11,
      height: 11,
      borderWidth: 0.8,
      borderColor: SOFT,
      backgroundColor: WHITE,
    });
  }
}
