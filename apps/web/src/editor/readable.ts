import { type Engine, LINT, layoutText, pageBox, topOf } from "@arture/engine";
import { mirrored, type Node, type NodeOf } from "@arture/schema";
import { drawThumbnail } from "./thumbnail";

const SIZE = 1100;
const TOO_MUCH = 0.3;
const HEADLINE = 0.1;
// a letter with more of it than this past the edge of the page is not a letter any more
const CUT = 0.2;
// how much of what lies around a letter has to be lighter than it, or all of that darker. a busy
// photo is both, so its letters stand out in places and still cannot be read
const AROUND = 0.65;
// points looked at across and down one letter
const [ACROSS, DOWN] = [9, 12];

const tone = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const LIGHT = Array.from({ length: 256 }, (_, v) => tone(v));

const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// how light every pixel of the page is
function lightness(engine: Engine, pageId: string, hidden?: Iterable<string>) {
  const canvas = document.createElement("canvas");
  const preview = hidden && new Map([...hidden].map((id) => [id, { visible: false }]));
  drawThumbnail(engine, pageId, canvas, SIZE, preview);
  const { width, height } = canvas;
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
  return (x: number, y: number) => {
    const [px, py] = [Math.floor(x), Math.floor(y)];
    if (px < 0 || py < 0 || px >= width || py >= height) return null;
    const i = (py * width + px) * 4;
    return (
      0.2126 * LIGHT[data[i]!]! + 0.7152 * LIGHT[data[i + 1]!]! + 0.0722 * LIGHT[data[i + 2]!]!
    );
  };
}

// from a point in a layer's own box to a pixel of a drawing of its page
export function toPage(engine: Engine, n: Node, zoom: number) {
  const { x, y } = engine.store.absolute(n.id);
  const turn = (n.rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [fx, fy] = mirrored(n);
  return (dx: number, dy: number) => {
    const [u, v] = [(dx - n.w / 2) * fx, (dy - n.h / 2) * fy];
    return [
      (x + n.w / 2 + u * cos - v * sin) * zoom,
      (y + n.h / 2 + u * sin + v * cos) * zoom,
    ] as const;
  };
}

// text that does not stand out on the finished page. the page is drawn with and without its
// words and compared letter by letter, so photos, veils and things in front all count
export function hardToRead(engine: Engine, pageId: string, ctx: CanvasRenderingContext2D) {
  const page = engine.store.get(pageId);
  const texts = engine.store
    .descendants(pageId)
    .map((id) => engine.store.get(id)!)
    .filter(
      (n): n is NodeOf<"text"> => n.type === "text" && n.visible && n.opacity >= LINT.decorative,
    );
  if (!page || !texts.length) return [];
  const zoom = SIZE / Math.max(page.w, page.h);
  const drawn = lightness(engine, pageId);
  const bare = lightness(
    engine,
    pageId,
    texts.map((n) => n.id),
  );
  return texts.flatMap((n) => {
    const pixel = toPage(engine, n, zoom);
    // an outline or a shadow is there to lift letters off a busy photo
    const lifted = !!n.strokes?.length || !!n.effects?.length;
    // a letter by its left end, its baseline, its width and its turn
    const standsOut = (
      x: number,
      y: number,
      w: number,
      turn: number,
      tall: number,
      least: number,
    ) => {
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      let [best, ink, out] = [1, 0, 0];
      const behind: number[] = [];
      for (let i = 0; i < ACROSS * DOWN; i++) {
        const u = (w * ((i % ACROSS) + 0.5)) / ACROSS;
        const v = tall * (0.8 * ((Math.floor(i / ACROSS) + 0.5) / DOWN) - 0.75);
        const at = pixel(x + u * cos - v * sin, y + u * sin + v * cos);
        const [a, b] = [drawn(...at), bare(...at)];
        if (a === null || b === null) {
          out++;
          continue;
        }
        behind.push(b);
        const k = contrast(a, b);
        if (k > best) [best, ink] = [k, a];
      }
      if (out / (ACROSS * DOWN) > CUT) return null;
      const clear = behind.filter((b) => contrast(b, ink) >= least);
      const lighter = clear.filter((b) => b > ink).length;
      const around = Math.max(lighter, clear.length - lighter) / behind.length;
      return best >= least && (lifted || around >= AROUND);
    };
    const layout = layoutText(ctx, n);
    const down = topOf(n, layout);
    let [letters, lost, big, cut] = [0, 0, 0, 0];
    for (const line of layout.lines)
      for (const { text, run, x: left, y = 0, w, turn = 0 } of line.pieces) {
        if (!text.trim()) continue;
        const signs = [...text];
        const count = signs.length;
        const large = run.size >= Math.min(page.w, page.h) * LINT.largeText;
        for (const [i, sign] of signs.entries()) {
          // a full stop or an accent is too little ink to judge
          if (!/[\p{L}\p{N}]/u.test(sign)) continue;
          const base = down + line.baseline + y;
          const least = large ? 2.2 : 3;
          const reads = standsOut(left + (w * i) / count, base, w / count, turn, run.size, least);
          letters++;
          if (large) big++;
          if (reads === null) cut++;
          else if (!reads) lost++;
        }
      }
    const words = n.runs
      .map((r) => r.text)
      .join("")
      .slice(0, 24);
    if (cut / letters >= TOO_MUCH) {
      const b = pageBox(engine.store, n);
      const [x, y] = [b.x + b.w / 2, b.y + b.h / 2].map(Math.round);
      return [
        {
          id: n.id,
          severity: "error" as const,
          message: `${cut} of ${letters} letters of "${words}" are cut off by the edge of the page. ${n.rotation ? `It turns about its middle, at ${x}, ${y}; ` : ""}move it in so every letter shows`,
        },
      ];
    }
    // two letters gone from a headline are two too many
    if (!letters || lost / letters < (big === letters ? HEADLINE : TOO_MUCH)) return [];
    return [
      {
        id: n.id,
        severity: "error" as const,
        message: `"${words}" is hard to read on the finished page: ${lost} of ${letters} letters hardly stand out. Change its colour, bring it in front, or calm what is behind it`,
      },
    ];
  });
}
