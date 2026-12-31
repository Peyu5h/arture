import { Button, Input } from "@arture/ui";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { useEffect, useState } from "react";
import { find, type Hit, show } from "./find";
import type { PdfSession } from "./session";

const WAIT = 200;
const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

export function FindBar({ s }: { s: PdfSession }) {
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

  const go = (by: number) => {
    if (!hits.length) return;
    const next = (at + by + hits.length) % hits.length;
    setAt(next);
    show(s, hits[next]!);
  };
  const close = () => {
    s.set("finding", false);
    s.vp?.canvas.focus();
  };
  const said = hits.length
    ? `${at + 1} of ${hits.length}${looking ? "+" : ""}`
    : text.trim() && !looking
      ? "Not found"
      : "";
  return (
    <search className="absolute top-2 right-2 z-20 flex items-center gap-1 rounded-md border border-border bg-surface p-1">
      <Input
        autoFocus
        value={text}
        placeholder="Find in the file"
        aria-label="Find in the file"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") go(e.shiftKey ? -1 : 1);
          if (e.key === "Escape") close();
        }}
        className="h-7 w-44 text-xs"
      />
      <span role="status" className="w-16 text-center text-fg-muted text-xs tabular-nums">
        {said}
      </span>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Previous"
        disabled={!hits.length}
        onClick={() => go(-1)}
      >
        <ChevronUp {...ic} />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Next"
        disabled={!hits.length}
        onClick={() => go(1)}
      >
        <ChevronDown {...ic} />
      </Button>
      <Button variant="ghost" size="icon" aria-label="Close" onClick={close}>
        <X {...ic} />
      </Button>
    </search>
  );
}
