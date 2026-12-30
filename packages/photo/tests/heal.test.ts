import { expect, it } from "vitest";
import { heal } from "../src/render/heal";

// a slope from dark to light with fine stripes, and a dark spot in the middle
function picture(w = 120, h = 90) {
  const data = new Uint8Array(w * h * 4);
  const cover = new Uint8Array(w * h);
  const plain = (x: number, y: number) => 60 + x + ((y >> 1) % 2) * 12;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const far = Math.hypot(x - 60, y - 45);
      const v = far < 7 ? 5 : plain(x, y);
      data.set([v, v, v, 255], i * 4);
      if (far < 10) cover[i] = 255;
    }
  return { w, h, data, cover, plain };
}

it("takes a spot away and leaves the slope and the stripes", () => {
  const p = picture();
  const before = p.data.slice();
  expect(heal(p)).toBe(true);
  let worst = 0;
  for (let i = 0; i < p.cover.length; i++) {
    if (!p.cover[i]) {
      expect(p.data[i * 4]).toBe(before[i * 4]);
      continue;
    }
    worst = Math.max(worst, Math.abs(p.data[i * 4]! - p.plain(i % p.w, Math.floor(i / p.w))));
  }
  expect(worst).toBeLessThan(8);
});

it("says so when nothing is left to take from", () => {
  const p = picture(20, 20);
  p.cover.fill(255);
  expect(heal(p)).toBe(false);
});
