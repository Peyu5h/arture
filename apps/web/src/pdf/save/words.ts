import { layoutText, topOf } from "@arture/engine";
import { corners, type Line, type Point } from "@arture/pdf";
import type { Words } from "@arture/pdf/write";
import type { Node, NodeOf } from "@arture/schema";
import type { PageNode, PdfSession } from "../session";
import { HIDE } from "../tool/shapes";

type Box = { x: number; y: number; w: number; h: number };
// px a word may come near a box that hides, before it goes with what is hidden
const NEAR = 2;

const radians = (degrees: number) => (degrees * Math.PI) / 180;
let ctx: CanvasRenderingContext2D | null = null;
const ruler = () => {
  ctx ??= document.createElement("canvas").getContext("2d");
  return ctx!;
};

// each line of a text layer, turned with the layer about its middle
function linesOfLayer(n: NodeOf<"text">, dx: number, dy: number): Words[] {
  const layout = layoutText(ruler(), n);
  const top = topOf(n, layout);
  const a = radians(n.rotation);
  return layout.lines.flatMap(({ pieces, baseline }) => {
    const first = pieces[0];
    if (!first) return [];
    const said = pieces.toSorted((p, q) => p.at - q.at).map((p) => p.said ?? p.text);
    const start = Math.min(...pieces.map((p) => p.x));
    const [x, y] = [start - n.w / 2, top + baseline - n.h / 2];
    return {
      text: said.join(""),
      x: dx + n.x + n.w / 2 + x * Math.cos(a) - y * Math.sin(a),
      y: dy + n.y + n.h / 2 + x * Math.sin(a) + y * Math.cos(a),
      angle: n.rotation,
      w: Math.max(...pieces.map((p) => p.x + p.w)) - start,
      size: Math.max(...pieces.map((p) => p.run.size)),
    };
  });
}

function inLayers(s: PdfSession, parent: string, dx = 0, dy = 0): Words[] {
  const { store } = s.engine;
  return store.childIds(parent).flatMap((id) => {
    const n = store.get(id) as Node;
    if (!n.visible) return [];
    if (n.type === "text") return linesOfLayer(n, dx, dy);
    return inLayers(s, id, dx + n.x, dy + n.y);
  });
}

// a line one word at a time
export const wordsIn = (line: Line): Words[] =>
  [...line.text.matchAll(/\S+/g)].map((m) => {
    const reach = { line, from: m.index, to: m.index + m[0].length };
    const [start, end] = corners(reach, 0, 0) as [Point, Point];
    const w = Math.hypot(end.x - start.x, end.y - start.y);
    return { text: m[0], ...start, w, angle: line.angle, size: line.size };
  });

async function onPage(s: PdfSession, page: PageNode): Promise<Words[]> {
  const read = page.source && (await s.words.page(page.source).catch(() => null));
  return (read?.lines ?? []).flatMap(wordsIn);
}

// what was read from a scan, which the file itself does not say
export async function wordsRead(s: PdfSession, { source }: PageNode) {
  const read = source && (await s.words.page(source).catch(() => null));
  return (read?.lines ?? []).filter((l) => l.strings[0]!.n < 0).flatMap(wordsIn);
}

export function meets({ x, y, w, size, angle }: Words, box: Box) {
  const a = radians(angle);
  const spots = [
    [0, -size],
    [w, -size],
    [w, size * 0.35],
    [0, size * 0.35],
  ].map(([u, v]) => [
    x + u! * Math.cos(a) - v! * Math.sin(a),
    y + u! * Math.sin(a) + v! * Math.cos(a),
  ]);
  const [xs, ys] = [spots.map((p) => p[0]!), spots.map((p) => p[1]!)];
  return (
    Math.max(...xs) > box.x - NEAR &&
    Math.min(...xs) < box.x + box.w + NEAR &&
    Math.max(...ys) > box.y - NEAR &&
    Math.min(...ys) < box.y + box.h + NEAR
  );
}

export const boxesOver = (s: PdfSession, page: string): Box[] =>
  s.engine.store.descendants(page).flatMap((id) => {
    const n = s.engine.store.get(id);
    return n?.role === HIDE && n.visible ? n : [];
  });

// all words but the hidden ones: those of the page, and those that were laid over it
export async function wordsLeft(s: PdfSession, page: PageNode) {
  const boxes = boxesOver(s, page.id);
  const left = (all: Words[]) => all.filter((w) => !boxes.some((box) => meets(w, box)));
  return { page: left(await onPage(s, page)), layers: left(inLayers(s, page.id)) };
}
