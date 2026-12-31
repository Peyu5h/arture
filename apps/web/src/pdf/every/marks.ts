import type { TextRun } from "@arture/schema";
import { LOOK, lineSize } from "../text-size";
import type { Every, Side } from "./settings";

export const FONT = "Arimo";
const SMALL = 9;
const LINE = SMALL * LOOK.lineHeight;
const INK = "#404040";
const MOST = 60;

type Page = { w: number; h: number; n: number; count: number };
// a text layer, as far as it differs from any other
export type Mark = {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  align: Side;
  rotation: number;
  opacity: number;
  runs: TextRun[];
};

function numberOf({ look, from, first }: NonNullable<Every["numbers"]>, { n, count }: Page) {
  if (n < from) return "";
  const [at, all] = [String(n - from + first), String(count - from + first)];
  return look.replace(/[19]/g, (digit) => (digit === "1" ? at : all));
}

// the lines at the edges. two in the same place stand one above the other
function lines(every: Every, page: Page): Mark[] {
  const { header, footer, numbers } = every;
  const edge = Math.min(36, page.w * 0.06);
  const all = [
    header && { ...header, row: "top" },
    numbers && { ...numbers, text: numberOf(numbers, page) },
    footer && { ...footer, row: "bottom" },
  ].filter((l) => l?.text.trim());
  const taken = new Map<string, number>();
  return all.flatMap((l) => {
    if (!l) return [];
    const place = `${l.row} ${l.side}`;
    const nth = taken.get(place) ?? 0;
    taken.set(place, nth + 1);
    const y = l.row === "top" ? edge / 2 + nth * LINE : page.h - edge / 2 - (nth + 1) * LINE;
    return {
      name: l.row === "top" ? "Header" : "Footer",
      x: edge,
      y,
      w: page.w - 2 * edge,
      h: LINE,
      align: l.side,
      rotation: 0,
      opacity: 1,
      runs: [{ text: l.text.trim(), font: FONT, weight: 400, size: SMALL, color: INK }],
    };
  });
}

function watermark(mark: Every["watermark"], page: Page): Mark[] {
  const text = mark?.text.trim();
  if (!mark || !text) return [];
  const run = { text, font: FONT, weight: 700, color: mark.color };
  const line = lineSize(run);
  const wide = page.w * mark.size * (mark.tiled ? 0.4 : 1);
  // short words would otherwise be taller than the page is wide
  const size = Math.min(wide / line.w, page.w * 0.4);
  const [w, h] = [line.w * size, line.h * size];
  const at = (cx: number, cy: number): Mark => ({
    name: "Watermark",
    x: cx - w / 2,
    y: cy - h / 2,
    w,
    h,
    align: "center",
    rotation: mark.angle,
    opacity: mark.opacity,
    runs: [{ ...run, size }],
  });
  if (!mark.tiled) return [at(page.w / 2, page.h / 2)];
  const step = Math.max(w * 1.25, Math.sqrt((page.w * page.h) / MOST));
  const cols = Math.ceil(page.w / step);
  const rows = Math.ceil(page.h / step);
  return Array.from({ length: cols * rows }, (_, i) => {
    const [col, row] = [i % cols, Math.floor(i / cols)];
    return at(((col + 0.5) * page.w) / cols, ((row + 0.5) * page.h) / rows);
  });
}

// what a page gets besides what is on it, from the back to the front
export const marksOf = (every: Every, page: Page) => [
  ...watermark(every.watermark, page),
  ...lines(every, page),
];
