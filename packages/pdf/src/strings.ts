import type { Letters } from "./font";
import { type Matrix, SAME, times } from "./matrix";

// the drawing list of a page as pdf.js gives it: glyphs and the gaps between them
type Glyph = { unicode: string; fontChar: string; width: number; isSpace: boolean };
export type DrawingList = { fnArray: ArrayLike<number>; argsArray: ArrayLike<unknown> };
export type Codes = Readonly<Record<string, number>>;

// one string as the page places it, in points from the top left of the page as it is seen
export type Said = {
  // its number in drawing order
  n: number;
  text: string;
  // where its baseline starts, which way it runs (clockwise, in degrees) and how long it is
  x: number;
  y: number;
  angle: number;
  w: number;
  size: number;
  // how far along each letter of the text ends
  ends: number[];
  // how much wider than drawn the font's own letters are; 1 is as they are
  stretch: number;
  font: string;
  color: string;
  // there to be found and copied, not seen, as over a scan
  hidden: boolean;
  room: number;
};

// what a page says, and which letters it says it with, by font
export type Read = { said: Said[]; letters: Map<string, Letters> };

type State = {
  ctm: Matrix;
  font: string;
  size: number;
  letter: number;
  word: number;
  stretch: number;
  leading: number;
  rise: number;
  mode: number;
  color: string;
};

const START: State = {
  ctm: SAME,
  font: "",
  size: 0,
  letter: 0,
  word: 0,
  stretch: 1,
  leading: 0,
  rise: 0,
  mode: 0,
  color: "#000000",
};
// a gap inside a string that reads as a space, in thousandths of the size
const SPACE = 180;
const INVISIBLE = 3;

const isMatrix = (v: unknown): v is ArrayLike<number> =>
  !!v && typeof v === "object" && 0 in v && 5 in v;
const matrixOf = (v: ArrayLike<number>): Matrix => [v[0]!, v[1]!, v[2]!, v[3]!, v[4]!, v[5]!];
const degrees = (radians: number) => (radians * 180) / Math.PI;

class Reader {
  private s: State;
  private stack: State[] = [];
  private tm: Matrix = SAME;
  private line: readonly [number, number] = [0, 0];
  private at: readonly [number, number] = [0, 0];
  readonly said: Said[] = [];
  readonly letters = new Map<string, Letters>();

  constructor(view: Matrix) {
    this.s = { ...START, ctm: view };
  }

  private set(patch: Partial<State>) {
    this.s = { ...this.s, ...patch };
  }

  private move(x: number, y: number) {
    this.line = [this.line[0] + x, this.line[1] + y];
    this.at = this.line;
  }

  private save() {
    this.stack.push(this.s);
  }

  private restore() {
    this.s = this.stack.pop() ?? this.s;
  }

  private transform(m: unknown) {
    if (isMatrix(m)) this.set({ ctm: times(this.s.ctm, matrixOf(m)) });
  }

  // the font can come with a graphics state as well
  private state(entries: readonly (readonly [string, unknown])[]) {
    for (const [key, value] of entries)
      if (key === "Font" && Array.isArray(value)) this.set({ font: value[0], size: value[1] });
  }

  private show(glyphs: readonly (Glyph | number)[]) {
    const { size, letter, word, stretch, rise, font, color, mode, ctm } = this.s;
    let text = "";
    let along = 0;
    const ends: number[] = [];
    const known: Letters = this.letters.get(font) ?? { seen: new Map() };
    this.letters.set(font, known);
    for (const g of glyphs) {
      if (typeof g === "number") {
        along -= (g * size) / 1000;
        if (-g > SPACE && text && !/\s$/.test(text)) {
          text += " ";
          ends.push(along);
        }
        continue;
      }
      known.seen.set(g.unicode, g.fontChar);
      if (g.unicode === " ") known.space = g.width;
      along += (g.width * size) / 1000 + letter + (g.isSpace ? word : 0);
      text += g.unicode;
      for (const _ of g.unicode) ends.push(along);
    }
    const m = times(times(ctm, this.tm), [stretch, 0, 0, 1, this.at[0], this.at[1] + rise]);
    const across = Math.hypot(m[0], m[1]);
    const up = Math.hypot(m[2], m[3]);
    this.said.push({
      n: this.said.length,
      text,
      x: m[4],
      y: m[5],
      angle: degrees(Math.atan2(m[1], m[0])),
      w: along * across,
      size: size * up,
      ends: ends.map((e) => e * across),
      stretch: up ? across / up : 1,
      font,
      color,
      hidden: mode === INVISIBLE,
      room: size ? (along / size) * 1000 : 0,
    });
    this.at = [this.at[0] + along * stretch, this.at[1]];
  }

  readonly run: Record<string, (args: never) => void> = {
    save: () => this.save(),
    restore: () => this.restore(),
    transform: (m: unknown) => this.transform(m),
    paintFormXObjectBegin: ([m]: [unknown]) => {
      this.save();
      this.transform(m);
    },
    paintFormXObjectEnd: () => this.restore(),
    beginText: () => {
      this.tm = SAME;
      this.line = [0, 0];
      this.at = this.line;
    },
    setTextMatrix: ([m]: [ArrayLike<number>]) => {
      this.tm = matrixOf(m);
      this.line = [0, 0];
      this.at = this.line;
    },
    moveText: ([x, y]: [number, number]) => this.move(x, y),
    setLeadingMoveText: ([x, y]: [number, number]) => {
      this.set({ leading: -y });
      this.move(x, y);
    },
    nextLine: () => this.move(0, -this.s.leading),
    setLeading: ([leading]: [number]) => this.set({ leading }),
    setCharSpacing: ([letter]: [number]) => this.set({ letter }),
    setWordSpacing: ([word]: [number]) => this.set({ word }),
    setHScale: ([percent]: [number]) => this.set({ stretch: percent / 100 }),
    setTextRise: ([rise]: [number]) => this.set({ rise }),
    setTextRenderingMode: ([mode]: [number]) => this.set({ mode }),
    setFont: ([font, size]: [string, number]) => this.set({ font, size }),
    setGState: ([entries]: [[string, unknown][]]) => this.state(entries),
    setFillRGBColor: ([color]: [string]) => this.set({ color }),
    showText: ([glyphs]: [(Glyph | number)[]]) => this.show(glyphs),
  };
}

// every string of a page in the order it is drawn. notes and form fields are drawn after the page
// and are not a part of its content, so the list has to be asked for without them
export function readPage(list: DrawingList, codes: Codes, view: Matrix): Read {
  const reader = new Reader(view);
  const by = new Map(Object.entries(reader.run).map(([name, run]) => [codes[name], run]));
  for (let i = 0; i < list.fnArray.length; i++)
    by.get(list.fnArray[i]!)?.((list.argsArray[i] ?? []) as never);
  return { said: reader.said, letters: reader.letters };
}
