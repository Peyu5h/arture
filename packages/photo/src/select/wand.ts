import type { Raster } from "./raster";

export type Pixels = { w: number; h: number; data: Uint8Array | Uint8ClampedArray };

// px that look like the one that was pressed. `touching` stops where the colour does; otherwise
// they are found everywhere. those that are only nearly alike are chosen in part, for a soft edge
export function alike(
  { w, h, data }: Pixels,
  x: number,
  y: number,
  tolerance: number,
  touching = true,
): Raster {
  const out = new Uint8Array(w * h);
  const at = (Math.floor(y) * w + Math.floor(x)) * 4;
  const [r, g, b, a] = [data[at]!, data[at + 1]!, data[at + 2]!, data[at + 3]!];
  const soft = Math.max(4, tolerance * 0.25);
  const score = (i: number) => {
    const k = i * 4;
    // see-through px are all the same, whatever colour is left in them
    const far = Math.max(
      a && data[k + 3]
        ? Math.max(Math.abs(data[k]! - r), Math.abs(data[k + 1]! - g), Math.abs(data[k + 2]! - b))
        : 0,
      Math.abs(data[k + 3]! - a),
    );
    if (far <= tolerance) return 255;
    return far >= tolerance + soft ? 0 : Math.round(255 * (1 - (far - tolerance) / soft));
  };
  if (!touching) {
    for (let i = 0; i < out.length; i++) out[i] = score(i);
    return { w, h, data: out };
  }
  // whole rows at a time, then whatever touches them above and below
  const seen = new Uint8Array(w * h);
  // true when what touches it may be alike too
  const take = (i: number) => {
    seen[i] = 1;
    out[i] = score(i);
    return out[i] === 255;
  };
  const todo = [Math.floor(y) * w + Math.floor(x)];
  while (todo.length) {
    const start = todo.pop()!;
    if (seen[start] || !take(start)) continue;
    const row = Math.floor(start / w) * w;
    let [left, right] = [start, start];
    while (left > row && !seen[left - 1] && take(left - 1)) left--;
    while (right < row + w - 1 && !seen[right + 1] && take(right + 1)) right++;
    for (let i = left; i <= right; i++) {
      if (row && !seen[i - w]) todo.push(i - w);
      if (row + w < out.length && !seen[i + w]) todo.push(i + w);
    }
  }
  return { w, h, data: out };
}
