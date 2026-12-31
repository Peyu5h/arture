import { corners, type Reach } from "@arture/pdf";
import type { PdfSession } from "./session";

// where a word stands: on the page of the file, or in a layer that lies over it
// with the words round it
export type Hit = { page: string; before: string; words: string; after: string } & (
  | { reach: Reach }
  | { layer: string }
);

const plain = (s: string) => s.toLocaleLowerCase();
function* places(text: string, wanted: string) {
  const all = plain(text);
  for (let at = all.indexOf(wanted); at >= 0; at = all.indexOf(wanted, at + wanted.length))
    yield at;
}

const ROUND = 48;
// cut between words
function round(text: string, from: number, long: number) {
  const start = from > ROUND ? text.indexOf(" ", from - ROUND) + 1 : 0;
  const end = from + long;
  const stop = text.length > end + ROUND * 2 ? text.lastIndexOf(" ", end + ROUND * 2) : text.length;
  return {
    before: `${start ? "…" : ""}${text.slice(Math.min(start, from), from)}`,
    words: text.slice(from, end),
    after: `${text.slice(end, Math.max(stop, end))}${stop < text.length ? "…" : ""}`,
  };
}

async function onPage(s: PdfSession, id: string, wanted: string): Promise<Hit[]> {
  const { store } = s.engine;
  const page = s.pages.find((p) => p.id === id);
  // a page that cannot be read has no words to find
  const words = page?.source && (await s.words.page(page.source).catch(() => null));
  const written = (words?.lines ?? []).flatMap((line) =>
    [...places(line.text, wanted)].map((from) => ({
      page: id,
      ...round(line.text, from, wanted.length),
      reach: { line, from, to: from + wanted.length },
    })),
  );
  const layers = store.descendants(id).flatMap((layer) => {
    const n = store.get(layer);
    const text = n?.type === "text" ? n.runs.map((r) => r.text).join("") : "";
    const from = plain(text).indexOf(wanted);
    return from < 0 ? [] : { page: id, layer, ...round(text, from, wanted.length) };
  });
  return [...written, ...layers];
}

// the hits of one page after the other, from the first page on
export async function* find(s: PdfSession, text: string): AsyncGenerator<Hit[]> {
  const wanted = plain(text.trim());
  if (!wanted) return;
  for (const { id } of s.pages) yield onPage(s, id, wanted);
}

// brings a hit into view and chooses it
export function show(s: PdfSession, hit: Hit) {
  const { vp, engine } = s;
  if (!vp || !engine.store.has(hit.page)) return;
  vp.activate(hit.page);
  const spots = "reach" in hit ? corners(hit.reach) : [engine.store.get(hit.layer)!];
  const { view, canvas } = vp;
  const { x, y } = spots[0]!;
  const [w, h] = [canvas.clientWidth / view.zoom, canvas.clientHeight / view.zoom];
  const inside = x > view.x && x < view.x + w * 0.9 && y > view.y + h * 0.1 && y < view.y + h * 0.9;
  if (!inside) {
    view.y = y - h / 3;
    if (x < view.x || x > view.x + w * 0.9) view.x = x - w / 3;
    vp.clamp();
  }
  engine.select("layer" in hit ? [hit.layer] : []);
  s.pick("reach" in hit ? [hit.reach] : []);
  vp.invalidate();
}
