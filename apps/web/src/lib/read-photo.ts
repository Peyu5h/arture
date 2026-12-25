import { COLOURS, type Colour, mainColours } from "@arture/assets/colour";

type Pixels = { data: ArrayLike<number>; width: number; height: number };
type Side = "left" | "right" | "top" | "bottom";
export type Read = {
  colours: Colour[];
  // the calmest side with nothing going on in it, and whether dark or light words show there
  room?: { side: Side; words: "light" | "dark" };
};

const GRID = 8;
const DEEP = 3;
// how much the light changes from one pixel of a small copy to the next before words suffer
const CALM = 14;

// reads a small copy of a photo, 64 pixels or so on its long side: finer detail is grain
export function readPhoto({ data, width, height }: Pixels): Read {
  const light = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return 0.3 * data[i]! + 0.59 * data[i + 1]! + 0.11 * data[i + 2]!;
  };
  const cells = Array.from({ length: GRID * GRID }, () => ({ change: 0, light: 0, n: 0 }));
  for (let y = 0; y < height - 1; y++)
    for (let x = 0; x < width - 1; x++) {
      const c = cells[Math.floor((y * GRID) / height) * GRID + Math.floor((x * GRID) / width)]!;
      const here = light(x, y);
      c.change += Math.abs(light(x + 1, y) - here) + Math.abs(light(x, y + 1) - here);
      c.light += here;
      c.n++;
    }
  const side = (inside: (col: number, row: number) => boolean) => {
    const list = cells.filter((_, i) => inside(i % GRID, Math.floor(i / GRID)));
    const change = list.map((c) => c.change / c.n).sort((a, b) => a - b);
    // a stray leaf is fine, a face is not: the busier part counts
    const busy = change.slice(-Math.ceil(change.length / 3));
    return {
      busy: busy.reduce((a, b) => a + b, 0) / busy.length,
      light: list.reduce((a, c) => a + c.light / c.n, 0) / list.length,
    };
  };
  const sides: [Side, ReturnType<typeof side>][] = [
    ["left", side((c) => c < DEEP)],
    ["right", side((c) => c >= GRID - DEEP)],
    ["top", side((_, r) => r < DEEP)],
    ["bottom", side((_, r) => r >= GRID - DEEP)],
  ];
  const [name, best] = sides.reduce((a, b) => (b[1].busy < a[1].busy ? b : a));
  return {
    colours: mainColours(data, 4, 3),
    ...(best.busy < CALM && {
      room: { side: name, words: best.light < 140 ? ("light" as const) : ("dark" as const) },
    }),
  };
}

const HAS_ROOM = /\b(space|room|minimal|plain|background|backdrop)\b/;
type Found = { w: number; h: number; author: string; read: Read };

// the order the photos came in, corrected by what is in them: room for words first, the asked
// shape and colour, and not one shoot over and over
export function pickPhotos<T extends Found>(
  list: readonly T[],
  { query, shape }: { query: string; shape?: "tall" | "wide" | "square" | undefined },
  most: number,
): T[] {
  const q = query.toLowerCase();
  const colour = COLOURS.find((c) => q.split(/\W+/).includes(c));
  const fits = ({ w, h }: T) => {
    const r = w / h;
    if (shape === "square") return r > 0.75 && r < 1.35;
    return shape === "tall" ? r < 0.95 : shape === "wide" ? r > 1.05 : true;
  };
  let left = list.map((p, i) => ({
    p,
    cost:
      i +
      (p.read.room ? 0 : HAS_ROOM.test(q) ? 10 : 2) +
      // a great photo can always be cropped
      (fits(p) ? 0 : 5) +
      (colour && !p.read.colours.includes(colour) ? 5 : 0),
  }));
  const out: T[] = [];
  while (out.length < most && left.length) {
    const best = left.reduce((a, b) => (b.cost < a.cost ? b : a));
    out.push(best.p);
    const look = String(best.p.read.colours);
    left = left
      .filter((x) => x !== best)
      .map(({ p, cost }) => ({
        p,
        cost:
          cost + (p.author === best.p.author ? 5 : 0) + (String(p.read.colours) === look ? 1.5 : 0),
      }));
  }
  return out;
}
