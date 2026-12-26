import { layoutText, read, rtl, setFont } from "@arture/engine";
import type { NodeOf, TextRun } from "@arture/schema";
import type { Moment } from "../model/motion";
import type { ClipOf } from "../model/schema";
import { arrive, pixel } from "./arrive";
import type { Ctx } from "./compose";
import { counted, drawCount } from "./count";
import { drawMark, marked } from "./mark";

type Node = NodeOf<"text">;
// words that arrive together, with the part of the whole they are
export interface Piece {
  text: string;
  run: TextRun;
  x: number;
  w: number;
  baseline: number;
  top: number;
  height: number;
  line: number;
  word: number;
}

const letters = (s: string) =>
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map(
        (g) => g.segment,
      )
    : [...s];

// every piece of a text in the order it is read, with the number of the word it is part of
function* reading(ctx: Ctx, node: Node): Generator<Piece> {
  let word = -1;
  for (const [line, l] of layoutText(ctx, node).lines.entries()) {
    const { baseline, top, height } = l;
    let gap = true;
    for (const p of read(l)) {
      if (!p.text.trim()) {
        gap = true;
        continue;
      }
      if (gap) word++;
      gap = false;
      yield { text: p.text, run: p.run, x: p.x, w: p.w, baseline, top, height, line, word };
    }
  }
}

type Parts = Record<"word" | "letter", Piece[]>;
type Way = "letter" | "word" | "line";
// pieces that move as one
interface Unit {
  pieces: Piece[];
  x: number;
  y: number;
  w: number;
  h: number;
}
// a layout is made again when a typeface arrives, so what is measured on it is kept with it
const known = new WeakMap<object, Partial<Parts>>();
function partsOf(ctx: Ctx, node: Node, way: keyof Parts) {
  const layout = layoutText(ctx, node);
  const parts = known.get(layout) ?? {};
  known.set(layout, parts);
  parts.word ??= [...reading(ctx, node)];
  if (way === "letter") parts.letter ??= parts.word.flatMap((p) => spelled(ctx, p));
  return parts[way]!;
}

function unitsOf(ctx: Ctx, node: Node, way: Way): Unit[] {
  if (way === "letter")
    return partsOf(ctx, node, way).map((p) => ({
      pieces: [p],
      x: p.x,
      y: p.top,
      w: p.w,
      h: p.height,
    }));
  const out: Unit[] = [];
  for (const p of partsOf(ctx, node, "word")) {
    const u = out[p[way]];
    if (!u) out[p[way]] = { pieces: [p], x: p.x, y: p.top, w: p.w, h: p.height };
    else {
      const [x, end] = [Math.min(u.x, p.x), Math.max(u.x + u.w, p.x + p.w)];
      Object.assign(u, { x, w: end - x });
      u.pieces.push(p);
    }
  }
  // an empty line has nothing to move
  return out.filter(Boolean);
}

function spelled(ctx: Ctx, p: Piece): Piece[] {
  // a joined script changes its letters when they are drawn alone
  if (rtl(p.text)) return [p];
  face(ctx, p.run);
  let said = "";
  return letters(p.text).map((text) => {
    said += text;
    const w = ctx.measureText(text).width;
    return { ...p, text, w, x: p.x + ctx.measureText(said).width - w };
  });
}

function face(ctx: Ctx, run: TextRun) {
  setFont(ctx, run);
  ctx.letterSpacing = `${run.spacing ?? 0}px`;
}

// how many parts are on their way at once
const spread = (n: number) => Math.max(2.5, n * 0.4);

interface Now {
  at: number;
  fps: number;
  // what the words are doing one by one, and what the whole text is doing
  motion: Moment | null;
  drawn: Moment | null;
}

// the words where they belong in their layout, or on the way there
export function write(ctx: Ctx, c: ClipOf<"text">, node: Node, { at, fps, motion: m, drawn }: Now) {
  const typing = m?.type === "type-on" || m?.type === "typewriter";
  if (c.mark) drawMark(ctx, c, partsOf(ctx, node, "word"), drawn);
  const on = c.mark && marked(partsOf(ctx, node, "word"), c.mark.on);
  const color = (p: Piece) => {
    const own = c.mark?.type === "ink" ? c.mark.color : c.mark?.ink;
    return (own && on?.has(p.word) ? own : null) ?? p.run.color;
  };
  if (typing || c.enter?.type === "typewriter") {
    typed(ctx, c, node, m, { at, fps, color });
    return;
  }
  const counts = c.enter?.type === "count" && counted(partsOf(ctx, node, "word"));
  const p = m?.type === "count" ? m.p : 1;
  if (counts && !m?.leaving) {
    pass(c, (edge) => {
      for (const w of partsOf(ctx, node, "word"))
        if (w === counts.piece)
          drawCount(ctx, counts, p, (t, x) => put(ctx, c, w, color, edge, t, x));
        else put(ctx, c, w, color, edge);
    });
    return;
  }
  if (!m || m.type === "draw") {
    pass(c, (edge) => {
      for (const w of partsOf(ctx, node, "word")) put(ctx, c, w, color, edge);
    });
    return;
  }
  const units = unitsOf(
    ctx,
    node,
    m.type === "track" ? "letter" : m.type === "words" ? "word" : (m.by ?? "word"),
  );
  const apart = spread(units.length);
  const gone = (m.leaving ? 1 - m.p : m.p) * (units.length - 1 + apart);
  pass(c, (edge) =>
    units.forEach((u, i) => {
      const [x, y] = [u.x + u.w / 2, u.y + u.h / 2];
      const t = Math.max(0, Math.min(1, (gone - i) / apart));
      const own = { ...m, type: m.type === "words" ? ("rise" as const) : m.type };
      ctx.save();
      // letters that start further from the middle and settle
      if (m.type === "track") ctx.translate((x - c.w / 2) * (1 - m.p) ** 3 * 0.45, 0);
      ctx.translate(x, y);
      arrive(
        ctx,
        { ...own, p: m.type === "track" ? m.p : m.leaving ? 1 - t : t },
        u,
        c.size,
        () => {
          ctx.translate(-x, -y);
          for (const w of u.pieces) put(ctx, c, w, color, edge);
        },
      );
      ctx.restore();
    }),
  );
}

// every edge before any letter, so none cuts into the letter beside it
function pass(c: ClipOf<"text">, draw: (edge: boolean) => void) {
  if (c.outline?.width) draw(true);
  draw(false);
}

function put(
  ctx: Ctx,
  c: ClipOf<"text">,
  p: Piece,
  color: (p: Piece) => string,
  edge: boolean,
  text = p.text,
  x = p.x,
) {
  face(ctx, p.run);
  const { shadow, outline } = c;
  // one shadow, under whatever is drawn first
  if (shadow && (edge || !outline?.width)) {
    const k = pixel(ctx) * c.size;
    ctx.shadowColor = shadow.color;
    ctx.shadowOffsetX = shadow.x * k;
    ctx.shadowOffsetY = shadow.y * k;
    ctx.shadowBlur = shadow.blur * k;
  }
  if (edge) {
    ctx.strokeStyle = outline!.color;
    // half of it is under the letter
    ctx.lineWidth = outline!.width * c.size * 2;
    ctx.lineJoin = "round";
    ctx.strokeText(text, x, p.baseline);
  } else {
    ctx.fillStyle = color(p);
    ctx.fillText(text, x, p.baseline);
  }
  if (shadow) ctx.shadowColor = "transparent";
}

// letters go where they will stay, so nothing shifts while the rest arrive
function typed(
  ctx: Ctx,
  c: ClipOf<"text">,
  node: Node,
  m: Moment | null,
  { at, fps, color }: { at: number; fps: number; color: (p: Piece) => string },
) {
  const all = partsOf(ctx, node, "word").map((p) => ({ p, signs: letters(p.text) }));
  const here = Math.round((m?.p ?? 1) * all.reduce((n, w) => n + w.signs.length, 0));
  // where the last letter ends
  let [x, baseline] = [all[0]?.p.x ?? 0, all[0]?.p.baseline ?? 0];
  pass(c, (edge) => {
    let room = here;
    for (const { p, signs } of all) {
      if (room <= 0) return;
      const text = signs.slice(0, room).join("");
      room -= signs.length;
      face(ctx, p.run);
      const w = ctx.measureText(text).width;
      const left = rtl(p.text) ? p.x + p.w - w : p.x;
      put(ctx, c, p, color, edge, text, left);
      [x, baseline] = [rtl(p.text) ? left - c.size * 0.2 : left + w, p.baseline];
    }
  });
  if (c.enter?.type !== "typewriter" && m?.type !== "typewriter") return;
  // steady while it types, then once a second
  if (!m && Math.floor((at / fps) * 2) % 2) return;
  ctx.fillStyle = c.color;
  ctx.fillRect(x + c.size * 0.06, baseline - c.size * 0.76, c.size * 0.07, c.size * 0.92);
}
