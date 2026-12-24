import {
  arrange,
  type DeckLook,
  grounds,
  groundUnder,
  mendSlide,
  Slide,
  SlideBrief,
} from "@arture/ai-client";
import type { Engine } from "@arture/engine";
import type { NodeOf } from "@arture/schema";

export const SIZE = { w: 1920, h: 1080 };

// read once for each brief, since the panel asks on every change of the design
const read = new WeakMap<object, SlideBrief | undefined>();
export function briefOf(engine: Engine, page: string): SlideBrief | undefined {
  const n = engine.store.get(page);
  if (n?.type !== "page" || !n.brief) return undefined;
  if (!read.has(n.brief)) read.set(n.brief, SlideBrief.safeParse(n.brief).data);
  return read.get(n.brief);
}

// the pages that are slides of a deck we made, in the order of the design
export const slidesOf = (engine: Engine) =>
  engine.store.pages().flatMap(({ id }) => {
    const brief = briefOf(engine, id);
    return brief ? [{ id, brief }] : [];
  });

export const isBare = (engine: Engine, page: string) => !engine.store.childIds(page).length;

// a page a deck can go on after
export const isWide = (engine: Engine, page: string) => {
  const { w, h } = engine.store.get(page) ?? SIZE;
  return Math.abs(w / h - SIZE.w / SIZE.h) < 0.02;
};

export type Plan = { title: string; audience: string; slides: Slide[]; look: DeckLook };

export function briefsOf({ title, audience, slides, look }: Plan): SlideBrief[] {
  // a slide nobody wrote anything for has nothing to show, and the ends may have moved
  const told = slides.filter((s) => s.title.trim());
  const all = arrange(told.map((s, i) => mendSlide(Slide.parse(s), i, told.length)));
  const on = grounds(all);
  return all.map((slide, i) => ({
    deck: { title, audience },
    look,
    slide,
    ground: groundUnder(slide, look, on[i]!),
  }));
}

export const propsOf = (brief: SlideBrief) => ({ brief, notes: brief.slide.notes });

// a page for every slide that has none, on the ground it will have, as one undo step. an empty
// page is taken for the first; the others follow the slide before them
export function pagesFor(
  engine: Engine,
  briefs: { id?: string; brief: SlideBrief }[],
  open: string,
) {
  const { store, history } = engine;
  const pages: string[] = [];
  const last = store.pages().at(-1)!.id;
  history.beginGroup();
  for (const [i, { id, brief }] of briefs.entries()) {
    if (id && briefOf(engine, id)) {
      pages.push(id);
      continue;
    }
    const background = brief.look.colours[brief.ground];
    const free = !i && store.has(open) && isBare(engine, open);
    const page = free ? open : engine.addPage(SIZE.w, SIZE.h, background, pages.at(-1) ?? last);
    engine.transact(() => engine.patchNode(page, { ...SIZE, background, ...propsOf(brief) }));
    pages.push(page);
  }
  history.endGroup();
  return pages;
}

// slides that were planned and never drawn, after a stop or a reload
export const unmade = (engine: Engine) => slidesOf(engine).filter(({ id }) => isBare(engine, id));

const NUMBER = "page-number";
export const isNumber = (n: { role?: string | undefined }) => n.role === NUMBER;

// page numbers follow the order of the pages. it is not an edit of anybody's, so undo skips it
export function renumber(engine: Engine) {
  const wrong = engine.store.pages().flatMap((p, i) => {
    const n = engine.store
      .childIds(p.id)
      .map((id) => engine.store.get(id)!)
      .find((x): x is NodeOf<"text"> => x.type === "text" && isNumber(x));
    const text = `${i + 1}`;
    return n && n.runs[0]!.text !== text ? [{ n, text }] : [];
  });
  if (!wrong.length) return;
  engine.transact(() => {
    for (const { n, text } of wrong) engine.patchNode(n.id, { runs: [{ ...n.runs[0]!, text }] });
  }, "migration");
}
export const numbered = NUMBER;
