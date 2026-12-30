import {
  DeckLook,
  houseLook,
  mendLook,
  mendSlide,
  mendWords,
  Outline,
  Slide,
  type SlideBrief,
  slidesIn,
} from "@arture/ai-client";
import { brandFor } from "../brand";
import { type Line, readPlan } from "../draft-line";

// id keeps a row the same row while the list around it changes
export type Planned = Slide & { id: string };
export type Outlined = {
  title: string;
  audience: string;
  slides: Planned[];
  look: DeckLook | undefined;
  // being written, for the first time or again
  writing: boolean;
  looking: boolean;
  error: { message?: string } | undefined;
};

type Told = { title?: unknown; audience?: unknown; slides?: unknown };
const words = (v: unknown) => (typeof v === "string" ? v : "");
// an unfinished slide is shown as far as it is written
const EMPTY: Slide = {
  title: "",
  message: "",
  kind: "statement",
  layout: "",
  facts: [],
  chart: { form: "none", unit: "", labels: [], series: [] },
  picture: "",
  photo: "",
  sample: false,
  notes: "",
};
const partial = (v: unknown): Slide => {
  const whole = Slide.safeParse(v).data;
  if (whole) return whole;
  const { title, message } = (v ?? {}) as Record<string, unknown>;
  return { ...EMPTY, title: words(title), message: words(message) };
};

// one slide in other words: an outline of one, changed the way they ask
export async function reworded(
  at: Promise<Line>,
  brief: SlideBrief,
  change: string,
  signal: AbortSignal,
): Promise<SlideBrief> {
  const { deck, slide } = brief;
  let got: Slide | undefined;
  const each = (plan: unknown) => {
    got = Outline.safeParse(plan).data?.slides[0];
  };
  const body = { brief: deck.title, count: 1, now: { ...deck, slides: [slide] }, change };
  await readPlan(at, "/outline", body, each, signal);
  if (!got) throw new Error("not rewritten");
  // it stays the slide it is, at its place
  const { kind } = slide;
  const { title, message, facts, picture, photo, sample, notes, chart } = got;
  const words = { title, message, facts, picture, photo, sample, notes };
  return { ...brief, slide: mendWords({ ...slide, ...words, chart, kind }) };
}

// the outline of a deck and its look, written at the same time and changed until it is right
export function deckPlan(at: Promise<Line>, brief: string) {
  let state: Outlined = {
    title: "",
    audience: "",
    slides: [],
    look: undefined,
    writing: false,
    looking: false,
    error: undefined,
  };
  const listeners = new Set<() => void>();
  const quit = new AbortController();
  let pen = new AbortController();
  const seen: string[] = [];
  let added = 0;
  let asked: string | undefined;
  // all the person wrote: asked for here, and by slide in the outline
  const wishes = [brief];
  const typed = new Map<string, string>();
  const set = (next: Partial<Outlined>) => {
    state = { ...state, ...next };
    for (const l of listeners) l();
  };
  const me = {
    get: () => state,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    set,
    said: () => [...wishes, ...typed.values()].join(" "),
    // writes the outline, or changes the one there is
    async write(change?: string): Promise<void> {
      const now = change
        ? { title: state.title, audience: state.audience, slides: state.slides }
        : undefined;
      const before = state;
      asked = change;
      if (change) wishes.push(change);
      pen = new AbortController();
      const signal = AbortSignal.any([quit.signal, pen.signal]);
      set({ writing: true, error: undefined });
      try {
        // a change may ask for more slides than the brief did
        const count = change ? slidesIn(change) : slidesIn(brief);
        const body = { brief, count, now, change };
        let got: Planned[] = [];
        const each = (plan: unknown) => {
          const { title, audience, slides } = (plan ?? {}) as Told;
          got = Array.isArray(slides) ? slides.map((x, i) => ({ ...partial(x), id: `s${i}` })) : [];
          // an old outline stays until the new one has caught up with it
          if (!now || got.length >= before.slides.length)
            set({ title: words(title), audience: words(audience), slides: got });
        };
        await readPlan(at, "/outline", body, each, signal);
        if (!got.length) throw new Error("no outline");
        set({
          writing: false,
          slides: got.map((s, i) => ({ ...s, ...mendSlide(s, i, got.length) })),
        });
      } catch (e) {
        if (quit.signal.aborted) return;
        // called off: a new outline keeps what is written so far, a change is dropped
        const { slides } = state;
        const whole = slides.map((s, i) => ({ ...s, ...mendSlide(s, i, slides.length) }));
        const error = signal.aborted ? undefined : (e as Error);
        set({ slides: whole, ...(now && before), writing: false, error });
      }
    },
    // how it all looks; ours stands in when nobody answers
    async restyle() {
      set({ looking: true });
      let look: DeckLook | undefined;
      const slides = state.writing ? [] : state.slides.map((s) => s.title);
      const each = (plan: unknown) => {
        look = DeckLook.safeParse(plan).data;
      };
      const brand = brandFor(brief, undefined, true);
      const asked = { brief: brand ? `${brief}\n\n${brand}` : brief, slides, seen };
      await readPlan(at, "/look", asked, each, quit.signal).catch(() => {});
      if (quit.signal.aborted) return;
      look = mendLook(look ?? houseLook(seen));
      seen.push(`${look.name}: ${look.idea}`.slice(0, 400));
      set({ look, looking: false });
    },
    edit(i: number, p: Partial<Slide>) {
      set({ slides: state.slides.map((s, k) => (k === i ? { ...s, ...p } : s)) });
      const s = state.slides[i];
      if (s) typed.set(s.id, `${s.title} ${s.message}`);
    },
    move(from: number, to: number) {
      const slides = [...state.slides];
      if (!slides[from] || to < 0 || to >= slides.length) return;
      slides.splice(to, 0, ...slides.splice(from, 1));
      set({ slides });
    },
    remove: (i: number) => set({ slides: state.slides.toSpliced(i, 1) }),
    // before the last one, which closes the talk
    add() {
      const { slides } = state;
      const id = `n${added++}`;
      set({ slides: slides.toSpliced(Math.max(1, slides.length - 1), 0, { ...EMPTY, id }) });
      return id;
    },
    // what failed, once more
    again: () => me.write(asked),
    halt: () => pen.abort(),
    quit: () => quit.abort(),
  };
  void me.write();
  void me.restyle();
  return me;
}
export type DeckPlan = ReturnType<typeof deckPlan>;
