import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { localDocs } from "@/lib/local-docs";
import type { Ctx } from "../../commands";
import { wantsDeck } from "../brief";
import type { Line } from "../draft-line";
import type { Deck } from "./card";
import { deckPlan } from "./plan";
import { type SlideWish, slideRequest } from "./slide-request";
import { slideWork } from "./slide-work";
import { briefOf, briefsOf, isBare, isWide, renumber, unmade } from "./slides";
import { studio } from "./studio";

// a deck, or one of its slides made again, at its place in the conversation. mark is the design
// as it was before
export type DeckEntry = { id: string; at: number; text: string; deck: Deck; mark?: unknown };
export type SlideEntry = Pick<SlideWish, "what" | "wish"> & {
  id: string;
  at: number;
  text: string;
  page: string;
  mark: unknown;
};
type Around = {
  host: string | null | undefined;
  wake: () => void;
  put: (e: Omit<DeckEntry, "id" | "at"> | Omit<SlideEntry, "id" | "at">, id?: string) => string;
  drop: (id: string) => void;
};
const none = () => () => {};

export function useDeck({ engine, vp, pageId }: Ctx, docId: string, around: Around) {
  const { host, wake, put, drop } = around;
  // the line to the agent opens with the first thing asked, so the work begins before it is there
  const [line] = useState(() => {
    let resolve: (l: Line) => void = () => {};
    const promise = new Promise<Line>((r) => {
      resolve = r;
    });
    return { promise, resolve };
  });
  useEffect(() => {
    if (host) line.resolve({ host, docId });
  }, [host, docId, line]);
  const [crew] = useState(() => studio(engine, line.promise));
  const work = useSyncExternalStore(crew.work.subscribe, crew.work.get, crew.work.get);
  // the outline that waits for a yes
  const [open, setOpen] = useState<{ id: string; text: string; deck: Deck } | null>(null);
  const plan = open?.deck.plan;
  const writing = useSyncExternalStore(
    plan?.subscribe ?? none,
    () => !!plan?.get().writing,
    () => false,
  );
  useEffect(() => () => void crew.work.stop(), [crew]);
  useEffect(() => {
    let due = false;
    const off = engine.store.subscribe(() => {
      if (due) return;
      due = true;
      queueMicrotask(() => {
        due = false;
        renumber(engine);
      });
    });
    return () => void off();
  }, [engine]);

  const drawing = [...work].flatMap(([id, w]) => (w.state === "drawing" ? [id] : []));
  const busy = writing || crew.work.busy();
  const first = useRef<string>(undefined);
  useEffect(() => {
    if (busy || !first.current) return;
    if (engine.store.has(first.current)) vp.setPage(first.current);
    first.current = undefined;
  }, [busy, engine, vp]);

  const make = (e: DeckEntry) => {
    const { plan, pages } = e.deck;
    const { look, ...p } = plan.get();
    if (!look) return;
    const slides = p.slides.filter((s) => s.title.trim());
    plan.set({ slides });
    // after an undo of all of it, it is made as if for the first time
    const goesOn = pages?.some((id) => briefOf(engine, id));
    const mark = goesOn ? e.mark : engine.history.mark();
    if (pages && !goesOn) drop(e.id);
    const all = briefsOf({ ...p, slides, look }).map((brief, i) => ({ brief, id: pages?.[i] }));
    engine.select([]);
    const made = crew.make(all, isBare(engine, pageId) ? pageId : "");
    first.current = made[0];
    put({ text: e.text, deck: { plan, pages: made }, mark }, goesOn || !pages ? e.id : undefined);
    setOpen(null);
    if (p.title) localDocs.name(docId, p.title);
    // the panel is here at once after a reload and says which slides are missing
    localDocs.update(docId, { chat: true });
  };

  return {
    busy,
    waiting: !!open && !writing,
    // slides that were on their way when the page was closed
    left: busy ? [] : unmade(engine),
    crew,
    // the newest layer of the slide that is drawn furthest to the front
    layers: engine.store
      .pages()
      .filter((p) => drawing.includes(p.id))
      .slice(0, 1)
      .flatMap((p) => engine.store.childIds(p.id).slice(-1)),
    make,
    rest() {
      wake();
      crew.draw(unmade(engine).map(({ id, brief }) => ({ page: id, brief })));
    },
    again(e: DeckEntry, i: number) {
      const page = e.deck.pages?.[i];
      const brief = page && briefOf(engine, page);
      if (!brief || isBare(engine, page)) return make(e);
      crew.draw([{ page, brief, again: { what: "redo" } }]);
    },
    close(e: DeckEntry) {
      e.deck.plan.quit();
      setOpen(null);
      drop(e.id);
    },
    stop() {
      if (!writing || !open) return void crew.stop();
      const { plan } = open.deck;
      if (plan.get().slides.length) return plan.halt();
      plan.quit();
      drop(open.id);
      setOpen(null);
    },
    // whether these words were for us
    take(text: string) {
      const asked = slideRequest(text);
      const page = asked?.n ? engine.store.pages()[asked.n - 1]?.id : pageId;
      if (asked && page && briefOf(engine, page)) {
        wake();
        const { what, wish } = asked;
        put({ text, page, what, ...(wish && { wish }), mark: engine.history.mark() });
        crew.remake(page, asked);
        return true;
      }
      if (open?.deck.plan.get().slides.length) {
        void open.deck.plan.write(text);
        return true;
      }
      const blank = isBare(engine, pageId);
      if (!wantsDeck(text, blank) || !(blank || isWide(engine, pageId))) return false;
      wake();
      const deck = { plan: deckPlan(line.promise, text) };
      setOpen({ id: put({ text, deck }), text, deck });
      return true;
    },
  };
}

// wishes from the menu of a slide, in the words somebody would type
export function useSlideWork(ctx: Ctx, say: (text: string) => void, begin: (text: string) => void) {
  const now = useRef({ ctx, say, begin });
  now.current = { ctx, say, begin };
  const heard = useCallback(({ page, what }: Parameters<typeof slideWork.ask>[0]) => {
    const { ctx, say, begin } = now.current;
    const n = ctx.engine.store.pages().findIndex((p) => p.id === page) + 1;
    if (what === "redo") say(`Redo slide ${n}`);
    else if (what === "layout") say(`Another layout for slide ${n}`);
    else begin(`Rewrite slide ${n}: `);
  }, []);
  useEffect(() => slideWork.on(heard), [heard]);
}
