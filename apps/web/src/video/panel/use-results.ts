import { useEffect, useRef, useState } from "react";

type Page<T> = { items: T[]; failed: boolean; missing: boolean };
// pages of results, the next one when the end comes into view
export function useResults<T>(
  q: string,
  key: (t: T) => string,
  load: (q: string, page: number, signal: AbortSignal) => Promise<Page<T>>,
) {
  const [items, setItems] = useState<T[]>([]);
  const [asked, setAsked] = useState({ q, page: 1 });
  const [state, setState] = useState<"loading" | "idle" | "end" | "error" | "missing">("loading");
  const sentinel = useRef<HTMLDivElement>(null);
  const latest = useRef(load);
  latest.current = load;
  useEffect(() => {
    const t = setTimeout(() => setAsked((a) => (a.q === q ? a : { q, page: 1 })), 350);
    return () => clearTimeout(t);
  }, [q]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key is a plain function
  useEffect(() => {
    const abort = new AbortController();
    setState("loading");
    if (asked.page === 1) setItems([]);
    latest.current(asked.q, asked.page, abort.signal).then(
      (r) => {
        setItems((had) => {
          const seen = new Set(had.map(key));
          return [...had, ...r.items.filter((i) => !seen.has(key(i)))];
        });
        const none = r.missing ? "missing" : r.failed && asked.page === 1 ? "error" : "end";
        setState(r.items.length ? "idle" : none);
      },
      () => abort.signal.aborted || setState("error"),
    );
    return () => abort.abort();
  }, [asked]);
  useEffect(() => {
    if (state !== "idle") return;
    const io = new IntersectionObserver(
      ([e]) => e?.isIntersecting && setAsked((a) => ({ ...a, page: a.page + 1 })),
      { rootMargin: "500px" },
    );
    io.observe(sentinel.current!);
    return () => io.disconnect();
  }, [state]);
  const drop = (t: T) => setItems((all) => all.filter((x) => x !== t));
  return { items, state, sentinel, drop, q: asked.q };
}
