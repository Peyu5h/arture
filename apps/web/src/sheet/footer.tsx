import { isDate, type Sheet, said } from "@arture/sheet";
import { Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import type { Selection } from "./areas";
import { icon, tool } from "./bar/icons";
import type { Session } from "./session";
import { Tabs } from "./tabs";
import { useSteps } from "./use-session";

type Sums = { count: number; numbers: number; sum: number };
// a look at everything chosen, in parts so that a million cells do not hold up typing
async function sums(sheet: Sheet, sel: Selection, off: AbortSignal): Promise<Sums | null> {
  const all: Sums = { count: 0, numbers: 0, sum: 0 };
  const seen = new Set<number>();
  let work = 0;
  for (const area of sel.areas) {
    const b = sheet.trimmed(area);
    if (!b) continue;
    for (let r = b.r0; r <= b.r1; r++) {
      if (!sheet.rowTrack.sizeOf(r)) continue;
      for (let c = b.c0; c <= b.c1; c++) {
        const key = r * 16_384 + c;
        if (sel.areas.length > 1 && seen.has(key)) continue;
        if (sel.areas.length > 1) seen.add(key);
        const v = sheet.value(r, c);
        if (v === undefined || v === null || v === "") continue;
        all.count++;
        if (typeof v !== "number") continue;
        all.numbers++;
        all.sum += v;
      }
      work += b.c1 - b.c0 + 1;
      if (work < 40_000) continue;
      work = 0;
      await new Promise((ok) => setTimeout(ok));
      if (off.aborted) return null;
    }
  }
  return all;
}

export function Footer({ s, onLibrary }: { s: Session; onLibrary: () => void }) {
  const version = useSteps(s);
  const [now, setNow] = useState<Sums | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: any change may change them
  useEffect(() => {
    const { at, head, areas } = s.sel;
    if (areas.length === 1 && at.r === head.r && at.c === head.c && s.area.r1 - s.area.r0 < 2)
      return setNow(null);
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      const got = await sums(s.sheet, s.sel, abort.signal);
      if (!abort.signal.aborted) setNow(got);
    }, 40);
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [version, s]);
  const { at } = s.sel;
  const code = s.sheet.style(at.r, at.c).format;
  const say = (v: number, digits = 12) => said(Number(v.toPrecision(digits)), code).text;
  const zoom = (k: number) => {
    s.zoom = Math.min(2, Math.max(0.5, Math.round(k * 10) / 10));
    s.changed();
  };
  return (
    <footer className="flex h-9 shrink-0 items-center gap-2 border-border border-t bg-surface px-1.5">
      <Tabs s={s} onLibrary={onLibrary} />
      <output
        aria-label="Of what is chosen"
        className="ml-auto flex shrink-0 items-center gap-3 whitespace-nowrap pl-2 text-fg-muted text-xs tabular-nums"
      >
        {!!now?.numbers && now.count > 1 && (
          <>
            {/* days add up to nothing anybody means */}
            {!isDate(code) && <Fact label="Sum" text={say(now.sum)} />}
            <Fact label="Average" text={say(now.sum / now.numbers, 8)} className="max-sm:hidden" />
          </>
        )}
        {now && now.count > 1 && (
          <Fact label="Count" text={now.count.toLocaleString("en-US")} className="max-sm:hidden" />
        )}
      </output>
      <div className="flex shrink-0 items-center max-sm:hidden">
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => zoom(s.zoom - 0.1)}
          className={tool}
        >
          <Minus {...icon} size={14} />
        </button>
        <button
          type="button"
          title="Actual size"
          onClick={() => zoom(1)}
          className="h-7 w-11 rounded-sm text-center text-xs tabular-nums hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
        >
          {Math.round(s.zoom * 100)}%
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => zoom(s.zoom + 0.1)}
          className={tool}
        >
          <Plus {...icon} size={14} />
        </button>
      </div>
    </footer>
  );
}
const Fact = ({ label, text, className }: { label: string; text: string; className?: string }) => (
  <span className={className}>
    {label} <span className="font-medium text-fg">{text}</span>
  </span>
);
