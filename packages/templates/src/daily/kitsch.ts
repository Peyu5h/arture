import { leaf, star, wheel } from "@arture/assets/festive";
import { type Ink, oval, type Pt, poly, put, spin, times } from "@arture/assets/pen";
import type { card } from "../festive/card";

// how a print shop on the corner does it: outlines on outlines, every corner filled. done with care,
// as the joke only works when it is good at being bad
type Card = ReturnType<typeof card>;
type Write = Parameters<Card["write"]>;

// letters with a side, two rims and a face
export function wordArt(
  c: Card,
  [name, text, font, size, [x, y, w], face, more]: Write,
  { rim = "#ffffff", edge = "#c4001a", side = "#3a0008", by = 16 } = {},
) {
  const line = (color: string, width: number) => ({ ...more, stroke: { color, width } });
  c.group(name, () => {
    for (const k of [1, 0.75, 0.5, 0.25])
      c.write("Side", text, font, size, [x + by * k, y + by * k, w], side, line(side, size * 0.14));
    c.write("Outer rim", text, font, size, [x, y, w], edge, line(edge, size * 0.14));
    c.write("Inner rim", text, font, size, [x, y, w], rim, line(rim, size * 0.07));
    c.write("Face", text, font, size, [x, y, w], face, more);
  });
}

// a shouting star with words in it
export function shout(
  c: Card,
  text: string,
  [x, y, r]: readonly [x: number, y: number, r: number],
  { fill = "#ffe600", ink = "#d40000", turn = -10, points = 16, size = r * 0.44 } = {},
) {
  const spikes = (far: number): Ink =>
    poly(...times(points * 2, (i): Pt => spin((i * 180) / points, i % 2 ? far * 0.76 : far, x, y)));
  c.group("Shout", () => {
    c.draw("Edge", spikes(r * 1.1), ink);
    c.draw("Star", spikes(r), fill);
    const lines = text.split("\n").length;
    const lineHeight = 1;
    c.write(
      "Words",
      text,
      "Baloo 2",
      size,
      [x, y + size * (0.33 - (lines - 1) * 0.5), r * 1.9],
      ink,
      {
        ...{ lineHeight, rotation: turn },
      },
    );
  });
}

// the flash a new car has in an advert
export const glints = (at: readonly (readonly [number, number, number])[]): Ink =>
  at.flatMap(([x, y, s]) => [
    ...wheel(4, leaf(s, s * 0.14, 0.9), { x, y }),
    ...wheel(4, leaf(s * 0.5, s * 0.1, 0.9), { x, y, from: 45 }),
    ...oval(x, y, s * 0.1),
  ]);

export const starRow = (n: number, x: number, y: number, gap: number, r: number): Ink =>
  times(n, (i) => star(x + i * gap, y, r)).flat();

export const bolt = (x: number, y: number, size: number, turn = 0): Ink =>
  put(poly([10, -100], [-46, 14], [-6, 10], [-26, 100], [50, -22], [8, -16], [40, -100]), {
    x,
    y,
    size,
    turn,
  });

// a head somebody cut round in a hurry, with the white left on
export const sticker = (white = "#ffffff", w = 7) =>
  times(10, (i) => {
    const [x, y] = spin(i * 36, w);
    return { x: Math.round(x), y: Math.round(y), blur: 0, color: white };
  });

export const RAINBOW = ["#ff0040", "#ff8a00", "#ffee00", "#16c72e", "#00a2ff", "#7a1fe0"];

// every letter a colour of its own
export const rainbow = (text: string, font: string, size: number, weight = 700) => ({
  runs: [...new Intl.Segmenter("hi").segment(text)].map(({ segment }, i) => ({
    ...{ text: segment, font, size, weight, color: RAINBOW[i % RAINBOW.length]! },
  })),
});
