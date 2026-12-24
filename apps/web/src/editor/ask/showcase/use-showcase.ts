import type { Engine } from "@arture/engine";
import type { UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import { localDocs } from "@/lib/local-docs";
import { Showcase, type Turn } from "./format";
import { SHOWCASES, sameWords } from "./index";
import { fits, type Names, type Part, play, played } from "./play";

// a request answered with saved work, at its place among the messages
export type Shown = { id: string; at: number; text: string; m: UIMessage; mark?: unknown };
type Around = {
  // how many messages there are, and the entries that were taken back
  count: number;
  undone: ReadonlySet<string>;
  put: (s: Shown) => void;
  view: (pageId: string) => void;
};
type Open = { show: Showcase; names: Names; turns: { id: string; n: number; at: number }[] };

const message = (id: string, parts: Part[]): UIMessage => ({ id, role: "assistant", parts });
const turnOf = (s: Showcase, n: number): Turn => (n ? s.next[n - 1]! : s.start);
const read = async (id: string) => {
  const found = SHOWCASES.find((s) => s.id === id);
  return found && Showcase.safeParse((await found.load()).default).data;
};

// plays the finished examples of the empty panel, and the changes that go with them
export function useShowcase(engine: Engine, docId: string, { count, undone, put, view }: Around) {
  const [open, setOpen] = useState<Open | null>(null);
  const [work, setWork] = useState<{ id: string; since: number; layers: string[] } | null>(null);
  const [loading, setLoading] = useState(() => !!localDocs.get(docId)?.showcase);
  const stop = useRef<AbortController>(null);
  useEffect(() => () => stop.current?.abort(), []);

  // the conversation about an example lives with the design on this device
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, when the design opens
  useEffect(() => {
    const was = localDocs.get(docId)?.showcase;
    if (!was) return;
    void read(was.id).then((show) => {
      setLoading(false);
      if (!show) return;
      setOpen({ show, names: was.names, turns: was.turns });
      for (const { id, n, at } of was.turns) {
        const t = turnOf(show, n);
        const picture = n ? undefined : `/showcase/${show.id}.webp`;
        put({ id, at, text: t.prompt, m: message(id, played(t, was.names, picture)) });
      }
    });
  }, []);

  const kept = open?.turns.filter((t) => !undone.has(t.id)) ?? [];
  const begun = kept.some((t) => !t.n);
  // nothing but examples so far, so what they change is as they left it
  const alone = begun && open!.turns.every((t) => t.at === count);
  const left = begun
    ? open!.show.next.filter((_, i) => !kept.some((t) => t.n === i + 1))
    : ([] as Turn[]);

  // what was taken back does not return with the page
  useEffect(() => {
    const saved = localDocs.get(docId)?.showcase;
    const turns = saved?.turns.filter((t) => !undone.has(t.id)) ?? [];
    if (!saved || turns.length === saved.turns.length) return;
    localDocs.update(docId, {
      showcase: turns.some((t) => !t.n) ? { ...saved, turns } : undefined,
    });
  }, [undone, docId]);

  const run = async (from: Open, n: number, pageId: string) => {
    const t = turnOf(from.show, n);
    const id = `show_${n}_${Date.now()}`;
    const shown = { id, at: count, text: t.prompt, mark: engine.history.mark() };
    const quit = new AbortController();
    stop.current = quit;
    const since = Date.now();
    engine.select([]);
    const r = await play(engine, pageId, t, from.names, quit.signal, (parts, layers) => {
      put({ ...shown, m: message(id, parts) });
      setWork({ id, since, layers });
    });
    setWork(null);
    if (!r.done) return setOpen(n ? from : null);
    const turns = [...from.turns.filter((x) => x.n !== n), { id, n, at: count }];
    setOpen({ ...from, names: r.names, turns });
    if (!n) {
      localDocs.name(docId, from.show.title);
      view(pageId);
    }
    localDocs.update(docId, { showcase: { id: from.show.id, names: r.names, turns } });
  };

  return {
    loading,
    work,
    begun,
    left,
    stop: () => stop.current?.abort(),
    // takes a request it has the finished work for; anything else is for the agent
    take(text: string, pageId: string, blank: boolean) {
      const first = blank && SHOWCASES.find((s) => sameWords(s.prompt, text));
      if (first) {
        setWork({ id: "", since: Date.now(), layers: [] });
        void read(first.id).then((show) => show && run({ show, names: {}, turns: [] }, 0, pageId));
        return true;
      }
      const n = open ? open.show.next.findIndex((t) => sameWords(t.prompt, text)) + 1 : 0;
      const t = n && alone && open?.show.next[n - 1];
      if (!t || !left.includes(t) || !fits(engine, t, open.names)) return false;
      void run(open, n, open.names.page!);
      return true;
    },
  };
}
