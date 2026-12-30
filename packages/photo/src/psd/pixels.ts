import type { PixelData } from "ag-psd";
import { TILE } from "../model/schema";

type Bytes = Uint8Array<ArrayBuffer>;
export type Tiles = [place: string, bytes: Bytes][];

// deep pictures come down to what a screen shows; those in 32 bits count light, not brightness
function reader({ data }: PixelData): (i: number) => number {
  if (data instanceof Uint16Array) return (i) => (data[i]! + 128) / 257;
  if (data instanceof Float32Array)
    return (i) => (i % 4 === 3 ? data[i]! : Math.max(0, data[i]!) ** (1 / 2.2)) * 255;
  return (i) => data[i]!;
}

// px as painted pieces, multiplied with how see-through they are; empty ones are left out
export function tilesOf(image: PixelData): Tiles {
  const { width, height } = image;
  const at = reader(image);
  const out: Tiles = [];
  for (let ty = 0; ty < height; ty += TILE)
    for (let tx = 0; tx < width; tx += TILE) {
      const piece = new Uint8Array(TILE * TILE * 4);
      let any = false;
      for (let y = ty; y < Math.min(height, ty + TILE); y++)
        for (let x = tx; x < Math.min(width, tx + TILE); x++) {
          const i = (y * width + x) * 4;
          const a = Math.min(255, Math.round(at(i + 3)));
          if (!a) continue;
          any = true;
          const to = ((y - ty) * TILE + x - tx) * 4;
          for (let c = 0; c < 3; c++) piece[to + c] = Math.round((at(i + c) * a) / 255);
          piece[to + 3] = a;
        }
      if (any) out.push([`${tx / TILE},${ty / TILE}`, piece]);
    }
  return out;
}

// a mask, which may lie anywhere, as pieces of the layer it belongs to
export function maskTiles(
  mask: PixelData | undefined,
  // where the mask begins, counted from the corner of the layer
  [left, top]: [number, number],
  [w, h]: [number, number],
  base: 0 | 1,
): Tiles {
  if (!mask) return [];
  const at = reader(mask);
  const out: Tiles = [];
  for (let ty = 0; ty < h; ty += TILE)
    for (let tx = 0; tx < w; tx += TILE) {
      const piece = new Uint8Array(TILE * TILE).fill(base * 255);
      const [x0, x1] = [Math.max(tx, left), Math.min(tx + TILE, left + mask.width)];
      const [y0, y1] = [Math.max(ty, top), Math.min(ty + TILE, top + mask.height)];
      if (x0 >= x1 || y0 >= y1) continue;
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++)
          piece[(y - ty) * TILE + x - tx] = Math.round(at(((y - top) * mask.width + x - left) * 4));
      out.push([`${tx / TILE},${ty / TILE}`, piece]);
    }
  return out;
}
