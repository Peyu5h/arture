import type { Engine } from "@arture/engine";
import { type Inked, quote } from "../collide";
import { drawThumbnail } from "../thumbnail";
import type { Issue } from "./look";

const SIZE = 700;
// a title may cross an edge on purpose, a date never does
const SMALL = 0.6;
// how much of a line has to lie on the other side, and how unlike the two sides are (0 to 255)
const [SHARE, STEP] = [0.14, 22];

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

// two plain colours meet behind these points; a photo or a soft fade is not that
export function twoGrounds(tones: number[]) {
  const all = [...tones].sort((a, b) => a - b);
  const middle = (all[0]! + all.at(-1)!) / 2;
  const [dark, light] = [all.filter((t) => t < middle), all.filter((t) => t >= middle)];
  if (Math.min(dark.length, light.length) < all.length * SHARE) return false;
  const step = mean(light) - mean(dark);
  const flat = (v: number[]) => v[Math.floor(v.length * 0.9)]! - v[Math.floor(v.length * 0.1)]!;
  return step > STEP && flat(dark) < step * 0.4 && flat(light) < step * 0.4;
}

// small words that lie half on a shape and half beside it
export function astride(engine: Engine, pageId: string, letters: Inked[]): Issue[] {
  const page = engine.store.get(pageId);
  if (!page || !letters.length) return [];
  const canvas = document.createElement("canvas");
  const hidden = new Map(letters.map((l) => [l.n.id, { visible: false }]));
  drawThumbnail(engine, pageId, canvas, SIZE, hidden);
  const { width, height } = canvas;
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
  const zoom = width / page.w;
  const sizes = letters.map(({ n }) => Math.max(...n.runs.map((r) => r.size)));
  return letters.flatMap(({ n, x, y }, i) => {
    if (sizes[i]! > Math.max(...sizes) * SMALL) return [];
    const tones: number[] = [];
    const [fromX, toX, fromY, toY] = [x[0]!, x[1]!, y[0]!, y[1]!].map((v) => Math.round(v * zoom));
    for (let py = Math.max(0, fromY!); py < Math.min(height, toY!); py += 2)
      for (let px = Math.max(0, fromX!); px < Math.min(width, toX!); px += 2) {
        const at = (py * width + px) * 4;
        tones.push(0.299 * data[at]! + 0.587 * data[at + 1]! + 0.114 * data[at + 2]!);
      }
    if (tones.length < 12 || !twoGrounds(tones)) return [];
    const message = `${quote(n)} lies across the edge of what is behind it; move it wholly on or wholly off`;
    return [{ id: n.id, severity: "error", message }];
  });
}
