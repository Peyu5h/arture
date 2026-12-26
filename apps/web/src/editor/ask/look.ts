import {
  composition,
  invented,
  issuesOf,
  Look,
  layerOf,
  pagesOf,
  type SlideBrief,
} from "@arture/ai-client";
import { leftOver, type Sample } from "@arture/ai-client/piece";
import type { Engine } from "@arture/engine";
import { isCutout } from "@arture/schema";
import { ensureFont, ensureScripts } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { collisions, type Inked, lettering } from "../collide";
import { measureContext } from "../design-check";
import { jammed } from "../jammed";
import { missingCutout, smallHero, sunkCutouts, whiteBoxes } from "../photo-check";
import { closeLook } from "../photo-tools";
import { hardToRead } from "../readable";
import { drawThumbnail } from "../thumbnail";
import { badlyPlaced } from "./behind";
import { barePrice, wantsCutout } from "./brief";

export type Work = {
  // layers the agent made for this request; all of them when left out
  mine?: ReadonlySet<string>;
  // what the user asked for, to hold the result against
  request?: string;
  // everything they said and what was on the page before: a fact that is not in it is made up
  known?: string;
  // the words of the library design it began from, by layer
  samples?: readonly Sample[];
  // it began on an empty page, so all of its layout is the agent's
  fresh?: boolean;
  // the slide of a deck it is, with its numbers
  brief?: SlideBrief;
};
export type Issue = { id: string; severity: string; message: string; fix?: string };

// designs that looked for a photo and have not placed one yet
export const searched = new WeakSet<Engine>();
// the long side of a page on its own, and of one among several
const [LARGE, SMALL] = [1100, 760];

export const soon = <T>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<undefined>((r) => setTimeout(r, ms))]);
export const jpeg = (c: HTMLCanvasElement) => c.toDataURL("image/jpeg", 0.85);

function drawable(engine: Engine) {
  const runs = [...engine.store.all()].flatMap((n) => (n.type === "text" ? n.runs : []));
  return soon(
    Promise.all([
      images.ready(engine),
      ensureScripts(runs.map((r) => r.text)),
      ...[...new Set(runs.map((r) => r.font))].map(ensureFont),
    ]),
    12_000,
  );
}

// the pages the agent is working on side by side, one page or layer up close when it is named.
// whatever the picture shows, the issues are those of all its pages
export async function look(engine: Engine, open: string, input: unknown = {}, work: Work = {}) {
  if (!engine.store.has(open)) return { ok: false as const, error: "no page is open" };
  const { id } = Look.safeParse(input).data ?? {};
  const named = id && layerOf(engine, id);
  if (id && !named) return { ok: false as const, error: `no layer "${id}"; read_doc lists them` };
  await drawable(engine);
  const on = named && engine.store.absolute(named).page?.id;
  if (named && named !== on) return closeLook(engine, on ?? open, named);

  const { mine } = work;
  const pages = pagesOf(
    engine,
    [...(mine ?? [])].filter((x) => engine.store.has(x)),
    on ?? open,
  );
  if (on && !pages.includes(on)) pages.push(on);
  const drawn = pages.map((page) => {
    const canvas = document.createElement("canvas");
    drawThumbnail(engine, page, canvas, LARGE);
    return { page, canvas };
  });
  const asked = wholeDesign(engine, pages, work);
  const issues = [
    ...asked,
    ...drawn
      .flatMap(({ page, canvas }) => pageIssues(engine, page, canvas, pages.length, work))
      // one photo to cut out at a time
      .filter((i) => !i.fix || !asked.some((a) => a.fix)),
  ];
  const one = drawn.find((d) => d.page === on) ?? (drawn.length === 1 ? drawn[0] : undefined);
  return {
    ok: true as const,
    image: jpeg(one?.canvas ?? together(engine, drawn)),
    ...(pages.length > 1 && { pages }),
    issues,
  };
}

// what the request asked for, wherever on its pages it is
function wholeDesign(engine: Engine, pages: string[], { request = "", known, samples = [] }: Work) {
  const issues: Issue[] = [];
  const add = (message: string) => issues.push({ id: pages[0]!, severity: "error", message });
  const all = [...engine.store.all()];
  if (known !== undefined)
    for (const n of all) {
      const words = n.type === "text" ? n.runs.map((r) => r.text).join("") : "";
      const made = words ? invented(words, known) : [];
      if (made.length)
        issues.push({
          id: n.id,
          severity: "error",
          message: `nobody gave ${made.map((m) => `"${m}"`).join(" or ")}; use their facts as written or leave it out`,
        });
    }
  for (const s of samples) {
    const n = engine.store.get(s.id);
    if (n?.type !== "text" || !leftOver(s, n.runs.map((r) => r.text).join(""))) continue;
    const message = `"${s.words}" is still the sample's; put what they gave there or delete the layer`;
    issues.push({ id: s.id, severity: "error", message });
  }
  const texts = all.flatMap((n) => (n.type === "text" ? n.runs : []));
  const price = barePrice(request, texts.map((r) => r.text).join(" "));
  if (price) add(`the price ${price} has lost its currency; write it as it was asked for`);
  if (all.some((n) => n.type === "image")) searched.delete(engine);
  else if (searched.has(engine))
    add("you found photos but none is on the page; place one as an image layer");
  if (wantsCutout(request) && !all.some(isCutout))
    issues.push(...pages.flatMap((p) => missingCutout(engine, p)).slice(0, 1));
  return issues;
}

function pageIssues(
  engine: Engine,
  page: string,
  canvas: HTMLCanvasElement,
  pages: number,
  { mine, fresh }: Work,
): Issue[] {
  const layers = engine.store.descendants(page);
  if (!layers.length && mine?.has(page))
    return [{ id: page, severity: "error", message: "this page is empty; design it or delete it" }];
  const measure = measureContext();
  const found = issuesOf(engine, page, measure);
  // what is already said about a layer is not said again in other words
  const known = (about: RegExp) =>
    new Set(found.flatMap((i) => (i.severity === "error" && about.test(i.message) ? [i.id] : [])));
  const [pale, crossed] = [known(/contrast| covers /), known(/run into/)];
  const letters = lettering(engine, page);
  // names and prices side by side are a table, line by line
  const tables = new Set(letters.filter((x) => rows(x) > 2).map((x) => x.n.id));
  return [
    ...whiteBoxes(engine, page, canvas),
    ...sunkCutouts(engine, page, canvas),
    // how big a photo is on someone's own page, or on one of several, is up to them
    ...(pages === 1 && layers.every((id) => mine?.has(id) ?? true) ? smallHero(engine, page) : []),
    ...collisions(letters).filter(
      (i) => !crossed.has(i.id) && !(tables.has(i.id) && /one phrase/.test(i.message)),
    ),
    ...jammed(engine, page, letters),
    ...hardToRead(engine, page, measure!).filter((i) => !pale.has(i.id)),
    ...found,
    ...(fresh
      ? [...badlyPlaced(engine, page, letters), ...composition(engine, page, measure!)]
      : []),
  ];
}
const rows = ({ n }: Inked) =>
  n.runs
    .map((r) => r.text)
    .join("")
    .split("\n").length;

// pages next to each other in their order, each under its number
function together(engine: Engine, drawn: { page: string; canvas: HTMLCanvasElement }[]) {
  const numbers = engine.store.pages().map((p) => p.id);
  const [gap, head] = [24, 34];
  const size = ({ width, height }: HTMLCanvasElement) => {
    const k = SMALL / Math.max(width, height);
    return [width * k, height * k] as const;
  };
  const cols = Math.min(drawn.length, size(drawn[0]!.canvas)[0] < SMALL ? 3 : 2);
  const w = Math.max(...drawn.map((d) => size(d.canvas)[0]));
  const h = Math.max(...drawn.map((d) => size(d.canvas)[1])) + head;
  const canvas = document.createElement("canvas");
  canvas.width = cols * (w + gap) + gap;
  canvas.height = Math.ceil(drawn.length / cols) * (h + gap) + gap;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 22px sans-serif";
  ctx.textBaseline = "middle";
  drawn.forEach(({ page, canvas: pic }, i) => {
    const x = gap + (i % cols) * (w + gap);
    const y = gap + Math.floor(i / cols) * (h + gap);
    ctx.fillText(`Page ${numbers.indexOf(page) + 1}`, x, y + head / 2);
    ctx.drawImage(pic, x, y + head, ...size(pic));
  });
  return canvas;
}
