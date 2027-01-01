import type { Ref } from "../cv";
import type { FontId } from "../fonts";

export type Measure = (text: string, font: FontId, size: number) => number;
export type Ink = { font: FontId; size: number; color: string; track?: number; link?: string };
export type Run = Ink & { text: string };
// what is on a page, from the top left corner, in points and in the order it is read
export type Piece =
  | (Run & { t: "text"; x: number; y: number; w: number; ref?: Ref | undefined })
  | { t: "box"; x: number; y: number; w: number; h: number; color: string; round?: number };
// a line, or what belongs to one. keep holds it on the page of the next one
export type Row = { h: number; gap: number; keep: boolean; draw: (y: number) => Piece[] };

export const widthOf = (m: Measure, { text, font, size, track = 0 }: Run) =>
  m(text, font, size) + track * text.length;

type Word = Run & { w: number; glued: boolean };
function wordsOf(m: Measure, runs: readonly Run[], width: number): (Word | "break")[] {
  let glued = false;
  return runs.flatMap((run) =>
    run.text.split(/(\n)|(?<=\s)/).flatMap((part): (Word | "break")[] => {
      if (part === "\n") return ["break"];
      if (!part) return [];
      const text = part.replace(/\s/g, " ");
      const word = (s: string, join: boolean): Word => ({
        ...run,
        text: s,
        w: widthOf(m, { ...run, text: s }),
        glued: join,
      });
      const joins = glued;
      glued = !/\s$/.test(text);
      const whole = word(text, joins);
      if (widthOf(m, { ...run, text: text.trimEnd() }) <= width) return [whole];
      // longer than a line, such as an address: cut where it has to be
      const cut: Word[] = [];
      let piece = "";
      for (const ch of text) {
        if (piece && widthOf(m, { ...run, text: piece + ch }) > width) {
          cut.push(word(piece, false));
          piece = "";
        }
        piece += ch;
      }
      return [...cut, word(piece, false)];
    }),
  );
}

export type Line = { parts: (Run & { x: number; w: number })[]; w: number };
export function wrap(m: Measure, runs: readonly Run[], width: number): Line[] {
  const lines: Word[][] = [[]];
  let x = 0;
  for (const w of wordsOf(m, runs, width)) {
    const line = lines.at(-1)!;
    if (w === "break") {
      lines.push([]);
      x = 0;
      continue;
    }
    const bare = w.w - (/\s$/.test(w.text) ? widthOf(m, { ...w, text: " " }) : 0);
    if (line.length && x + bare > width + 0.01) {
      // words that touch go over together
      const from = w.glued ? line.findLastIndex((p) => !p.glued) : line.length;
      const over = from > 0 ? line.splice(from) : [];
      lines.push([...over, w]);
      x = [...over, w].reduce((n, p) => n + p.w, 0);
    } else {
      line.push(w);
      x += w.w;
    }
  }
  return lines.map((words) => {
    const parts: Line["parts"] = [];
    let at = 0;
    for (const { glued: _, ...w } of words) {
      const last = parts.at(-1);
      const same =
        last &&
        last.font === w.font &&
        last.color === w.color &&
        last.size === w.size &&
        last.link === w.link &&
        last.track === w.track;
      if (same) {
        last.text += w.text;
        last.w += w.w;
      } else parts.push({ ...w, x: at });
      at += w.w;
    }
    const end = parts.at(-1);
    if (end) {
      end.text = end.text.trimEnd();
      end.w = widthOf(m, end);
      at = end.x + end.w;
    }
    return { parts, w: at };
  });
}

export type Para = {
  runs: readonly Run[];
  x: number;
  w: number;
  lead: number;
  align?: "centre" | "right";
  ref?: Ref | undefined;
  gap?: number;
  keep?: boolean;
};
// the middle of the letters stands in the middle of the line
export const baseline = (y: number, h: number, size: number) => y + h / 2 + size * 0.35;

export function para(m: Measure, p: Para): Row[] {
  const lines = wrap(m, p.runs, p.w);
  const size = Math.max(...p.runs.map((r) => r.size));
  const h = size * p.lead;
  return lines.map((line, i): Row => {
    const shift =
      p.align === "centre" ? (p.w - line.w) / 2 : p.align === "right" ? p.w - line.w : 0;
    return {
      h,
      gap: i ? 0 : (p.gap ?? 0),
      // neither the first line nor the last one is left alone
      keep: p.keep || (lines.length > 1 && (i === 0 || i === lines.length - 2)),
      draw: (y) =>
        line.parts.map((part) => ({
          ...part,
          t: "text",
          x: p.x + shift + part.x,
          y: baseline(y, h, size),
          ref: p.ref,
        })),
    };
  });
}

// draws more on the same line, before what is on it or after
export const beside = (row: Row, more: (y: number, h: number) => Piece[], before = true): Row => ({
  ...row,
  draw: (y) => (before ? [...more(y, row.h), ...row.draw(y)] : [...row.draw(y), ...more(y, row.h)]),
});
