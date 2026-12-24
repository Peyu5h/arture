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
import { type Line, readPlan } from "../draft-line";

export type Outlined = {
  title: string;
  audience: string;
  slides: Slide[];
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
  const { title, message, facts, photo, sample, notes, chart } = got;
  const words = { title, message, facts, photo, sample, notes };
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
  const seen: string[] = [];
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
    // writes the outline, or changes the one there is
    async write(change?: string) {
      const now = change
        ? { title: state.title, audience: state.audience, slides: state.slides }
        : undefined;
      const before = state;
      set({ writing: true, error: undefined });
      try {
        // a change may ask for more slides than the brief did
        const count = change ? slidesIn(change) : slidesIn(brief);
        const body = { brief, count, now, change };
        let got: Slide[] = [];
        const each = (plan: unknown) => {
          const { title, audience, slides } = (plan ?? {}) as Told;
          got = Array.isArray(slides) ? slides.map(partial) : [];
          // an old outline stays until the new one has caught up with it
          if (!now || got.length >= before.slides.length)
            set({ title: words(title), audience: words(audience), slides: got });
        };
        await readPlan(at, "/outline", body, each, quit.signal);
        if (!got.length) throw new Error("no outline");
        set({ writing: false, slides: got.map((s, i) => mendSlide(s, i, got.length)) });
      } catch (e) {
        if (!quit.signal.aborted) set({ ...(now && before), writing: false, error: e as Error });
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
      await readPlan(at, "/look", { brief, slides, seen }, each, quit.signal).catch(() => {});
      if (quit.signal.aborted) return;
      look = mendLook(look ?? houseLook(seen));
      seen.push(`${look.name}: ${look.idea}`.slice(0, 400));
      set({ look, looking: false });
    },
    quit: () => quit.abort(),
  };
  void me.write();
  void me.restyle();
  return me;
}
export type DeckPlan = ReturnType<typeof deckPlan>;
