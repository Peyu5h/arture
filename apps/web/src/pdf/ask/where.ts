import { corners, type Reach } from "@arture/pdf";
import type { Node } from "@arture/schema";
import { textOf } from "../replace";
import { placesOf } from "../respell";
import type { PageNode, PdfSession } from "../session";
import { boxOf } from "../tool/shapes";

type Box = { x: number; y: number; w: number; h: number };
export type Where = {
  find?: string | undefined;
  pages?: number[] | undefined;
  page?: number | undefined;
  line?: number | undefined;
};
// words of a page, and boxes on it
export type Spot = { page: PageNode; reach: Reach[]; boxes: Box[] };

export const wrong = (why: string): never => {
  throw new Error(why);
};
export const pageOf = (pages: readonly PageNode[], n: number) =>
  pages[n - 1] ?? wrong(`there is no page ${n}, the last one is ${pages.length}`);

const box = ({ x, y, w, h }: Node): Box => ({ x, y, w, h });

// where a step means: words by what they say, a whole line, or a box
export async function spotsOf(
  s: PdfSession,
  all: readonly PageNode[],
  q: Where & Partial<Box>,
): Promise<Spot[]> {
  if (q.find) {
    const { find } = q;
    const pages = (q.pages ?? (q.page ? [q.page] : null))?.map((n) => pageOf(all, n)) ?? all;
    const spots = await Promise.all(
      pages.map(async (page) => {
        const read = page.source && (await s.words.page(page.source).catch(() => null));
        const reach = (read?.lines ?? []).flatMap((line) =>
          placesOf(line.text, find).map(({ from, to }) => ({ line, from, to })),
        );
        const boxes = s.engine.store.descendants(page.id).flatMap((id) => {
          const n = s.engine.store.get(id);
          return n?.type === "text" && placesOf(textOf(n), find).length ? box(n) : [];
        });
        return { page, reach, boxes };
      }),
    );
    const found = spots.filter((p) => p.reach.length || p.boxes.length);
    return found.length ? found : wrong(`"${find}" is nowhere on these pages`);
  }
  const page = pageOf(all, q.page ?? wrong("say where: find, or page with line or a place"));
  if (q.line) {
    const line = await lineOf(s, page, q.page!, q.line);
    return [{ page, reach: [{ line, from: 0, to: line.text.length }], boxes: [] }];
  }
  const { x, y, w = 0, h = 0 } = q;
  if (x === undefined || y === undefined) return wrong("say where on the page: line, or x and y");
  return [{ page, reach: [], boxes: [{ x, y, w, h }] }];
}

export async function lineOf(s: PdfSession, page: PageNode, n: number, line: number) {
  const read = page.source && (await s.words.page(page.source));
  return read?.lines[line - 1] ?? wrong(`page ${n} has no line ${line}`);
}

// a little more than the words, so nothing of a letter is left
const EDGE = 1;
export function boxesOf({ reach, boxes }: Spot): Box[] {
  const words = reach.map((r) => {
    const { x, y, w, h } = boxOf(corners(r, 0.95, 0.3));
    return { x: x - EDGE, y: y - EDGE, w: w + EDGE * 2, h: h + EDGE * 2 };
  });
  return [...words, ...boxes];
}
