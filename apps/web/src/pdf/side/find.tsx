import { Button, cn, Input, toast } from "@arture/ui";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { find, type Hit, show } from "../find";
import { replaceAll } from "../replace";
import type { PdfSession } from "../session";

const WAIT = 200;
// more than anybody reads through; the arrows still go to all of them
const LISTED = 300;
const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

// every place the words are at, page by page
export function FindPanel({ s }: { s: PdfSession }) {
  const [text, setText] = useState("");
  const [words, setWords] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [at, setAt] = useState(0);
  const [looking, setLooking] = useState(false);

  // what is found changes with the file: with a replacement, a step back, a page that goes
  const [seen, setSeen] = useState(0);
  useEffect(() => {
    let timer = 0;
    const off = s.engine.store.subscribe(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => setSeen((n) => n + 1), WAIT);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, [s]);

  const shown = useRef("");
  // biome-ignore lint/correctness/useExhaustiveDependencies: seen says that the file changed
  useEffect(() => {
    let off = false;
    const look = async () => {
      // the same words again leave the view where it is
      const jump = shown.current !== text;
      shown.current = text;
      if (jump) setHits([]);
      setLooking(true);
      let all: Hit[] = [];
      for await (const more of find(s, text)) {
        if (off) return;
        if (jump && !all.length && more[0]) show(s, more[0]);
        all = [...all, ...more];
        if (jump && more.length) setHits(all);
      }
      if (off) return;
      setHits(all);
      setAt((at) => (jump ? 0 : Math.max(0, Math.min(at, all.length - 1))));
      setLooking(false);
    };
    const timer = setTimeout(() => void look(), WAIT);
    return () => {
      off = true;
      clearTimeout(timer);
    };
  }, [s, text, seen]);

  const open = (i: number) => {
    setAt(i);
    show(s, hits[i]!);
  };
  const go = (by: number) => hits.length && open((at + by + hits.length) % hits.length);
  const pages = useMemo(() => {
    const by = new Map<string, { hit: Hit; i: number }[]>();
    hits.slice(0, LISTED).forEach((hit, i) => {
      by.set(hit.page, [...(by.get(hit.page) ?? []), { hit, i }]);
    });
    return [...by];
  }, [hits]);
  const said = hits.length
    ? `${at + 1} of ${hits.length}${looking ? "+" : ""}`
    : text.trim() && !looking
      ? "Not found"
      : "";
  const swap = (hit?: Hit) =>
    s.during("Replacing", async () => {
      const count = await replaceAll(s, text.trim(), words, hit);
      if (!hit) toast(count === 1 ? "Replaced in one place" : `Replaced in ${count} places`);
    });
  const step = (label: string, by: number, Icon: typeof ChevronUp) => (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      disabled={!hits.length}
      onClick={() => go(by)}
    >
      <Icon {...ic} />
    </Button>
  );
  return (
    <>
      <search className="sticky top-0 z-10 bg-surface p-3">
        <div className="relative">
          <Search
            size={14}
            strokeWidth={1.5}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-fg-subtle"
          />
          <Input
            autoFocus
            type="search"
            value={text}
            placeholder="Find in the file"
            aria-label="Find in the file"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") go(e.shiftKey ? -1 : 1);
              if (e.key === "Escape") s.vp?.canvas.focus();
            }}
            className="pl-7"
          />
        </div>
        <div className="mt-1.5 flex h-7 items-center justify-between">
          <span role="status" className="text-fg-muted text-xs tabular-nums">
            {said}
          </span>
          <span className="flex">
            {step("Previous", -1, ChevronUp)}
            {step("Next", 1, ChevronDown)}
          </span>
        </div>
        <Input
          value={words}
          placeholder="Replace with"
          aria-label="Replace with"
          onChange={(e) => setWords(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && hits[at]) void swap(hits[at]);
          }}
          className="mt-1"
        />
        <div className="mt-1.5 flex gap-1.5">
          <Button size="sm" disabled={!hits[at]} onClick={() => void swap(hits[at])}>
            Replace
          </Button>
          <Button size="sm" disabled={!hits.length || looking} onClick={() => void swap()}>
            Replace all
          </Button>
        </div>
      </search>
      {pages.map(([id, list]) => (
        <section key={id} className="px-1.5 pb-3">
          <h3 className="px-1.5 pb-1 text-fg-subtle text-xs">
            Page {s.pages.findIndex((p) => p.id === id) + 1}
          </h3>
          {list.map(({ hit, i }) => (
            <button
              key={i}
              type="button"
              aria-current={i === at}
              onClick={() => open(i)}
              className={cn(
                "block w-full rounded-sm px-1.5 py-1.5 text-left text-fg-muted text-xs leading-relaxed hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
                i === at && "bg-surface-active",
              )}
            >
              <span className="line-clamp-2 break-words">
                {hit.before}
                <mark className="rounded-xs bg-transparent font-medium text-fg">{hit.words}</mark>
                {hit.after}
              </span>
            </button>
          ))}
        </section>
      ))}
    </>
  );
}
