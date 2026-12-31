import { Button, cn, Input } from "@arture/ui";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { find, type Hit, show } from "../find";
import type { PdfSession } from "../session";

const WAIT = 200;
// more than anybody reads through; the arrows still go to all of them
const LISTED = 300;
const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

// every place the words are at, page by page
export function FindPanel({ s }: { s: PdfSession }) {
  const [text, setText] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [at, setAt] = useState(0);
  const [looking, setLooking] = useState(false);

  useEffect(() => {
    let off = false;
    const look = async () => {
      setHits([]);
      setAt(0);
      setLooking(true);
      let all: Hit[] = [];
      for await (const more of find(s, text)) {
        if (off) return;
        if (!all.length && more[0]) show(s, more[0]);
        all = [...all, ...more];
        if (more.length) setHits(all);
      }
      if (!off) setLooking(false);
    };
    const timer = setTimeout(() => void look(), WAIT);
    return () => {
      off = true;
      clearTimeout(timer);
    };
  }, [s, text]);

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
      <search className="sticky top-0 z-10 bg-surface p-3 pb-1.5">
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
