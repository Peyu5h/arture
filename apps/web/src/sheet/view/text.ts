import type { Style } from "@arture/sheet";

export const SIZE = 13;
const widths = new Map<string, number>();
let measuring: CanvasRenderingContext2D | null = null;

// figures of one width come from a font of their own, everything else from the interface font
export const fontOf = (s: Style, family: string, k = 1) =>
  `${s.italic ? "italic " : ""}${s.bold ? 600 : 400} ${Math.round((s.size ?? SIZE) * k * 100) / 100}px Figures, ${family}`;

export function widthOf(text: string, font: string): number {
  const key = `${font}|${text}`;
  let w = widths.get(key);
  if (w === undefined) {
    measuring ??= document.createElement("canvas").getContext("2d")!;
    measuring.font = font;
    w = measuring.measureText(text).width;
    if (widths.size > 20_000) widths.clear();
    widths.set(key, w);
  }
  return w;
}

// lines no wider than the cell; a word longer than that is broken
export function wrapped(text: string, font: string, w: number): string[] {
  const lines: string[] = [];
  for (const piece of text.split("\n")) {
    if (widthOf(piece, font) <= w) {
      lines.push(piece);
      continue;
    }
    let line = "";
    for (const word of piece.split(/(?<=[\s-])/)) {
      if (widthOf((line + word).trimEnd(), font) <= w) {
        line += word;
        continue;
      }
      if (line) lines.push(line.trimEnd());
      line = word;
      while (widthOf(line.trimEnd(), font) > w && line.length > 1) {
        let n = line.length - 1;
        while (n > 1 && widthOf(line.slice(0, n), font) > w) n--;
        lines.push(line.slice(0, n));
        line = line.slice(n);
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

// the font has to be there before widths are remembered
export async function loadFigures(): Promise<void> {
  if ([...document.fonts].some((f) => f.family === "Figures")) return;
  const face = new FontFace("Figures", "url(/fonts/Figures.woff2)", { weight: "100 900" });
  document.fonts.add(face);
  await Promise.allSettled([
    face.load(),
    document.fonts.load(`13px ${getComputedStyle(document.body).fontFamily}`),
  ]);
  widths.clear();
}
