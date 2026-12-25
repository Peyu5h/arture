import { Button, SegmentedControl } from "@arture/ui";
import { ArrowLeftRight } from "lucide-react";
import { useState } from "react";
import { fromPx, inPx, MAX, MIN, type OwnSize as Own, ownSizes, UNITS } from "@/lib/presets";
import { Begin, row, Sheet } from "./sheet";

const units = UNITS.map((u) => ({ value: u, label: u }));
const FIRST: Own = { w: 1200, h: 800, unit: "px" };

// a size in any unit, drawn as it is typed. what was made before comes back with one click
export function OwnSize({ onPick }: { onPick: (s: { w: number; h: number }) => void }) {
  const [before] = useState(ownSizes.list);
  const [{ w, h, unit }, set] = useState(() => before[0] ?? FIRST);
  const [typed, setTyped] = useState({ w: String(w), h: String(h) });
  const px = { w: inPx(w, unit), h: inPx(h, unit) };
  const ok = Object.values(px).every((v) => v >= MIN && v <= MAX);
  const put = (s: Own) => {
    set(s);
    setTyped({ w: String(s.w), h: String(s.h) });
  };
  const go = (s: Own) => {
    ownSizes.add(s);
    onPick({ w: inPx(s.w, s.unit), h: inPx(s.h, s.unit) });
  };
  const field = (side: "w" | "h", name: string) => (
    <label className="flex h-9 w-28 items-center gap-2 rounded-sm border border-border-strong bg-surface-raised px-2.5 text-fg-muted text-sm focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
      <span aria-hidden>{side.toUpperCase()}</span>
      <input
        // the first thing to do here is to type a size
        // biome-ignore lint/a11y/noAutofocus: asked for with the click that opened this
        autoFocus={side === "w"}
        aria-label={name}
        inputMode="decimal"
        value={typed[side]}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const text = e.target.value.replace(",", ".");
          setTyped({ ...typed, [side]: text });
          set({ w, h, unit, [side]: Number(text) || 0 });
        }}
        className="w-full min-w-0 bg-transparent text-fg tabular-nums outline-none"
      />
    </label>
  );
  return (
    <div className="mt-5 flex flex-wrap items-start gap-x-10 gap-y-6">
      <form
        aria-label="Your own size"
        className="flex flex-wrap items-start gap-x-8 gap-y-6 sm:min-h-44"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) go({ w, h, unit });
        }}
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-1.5">
            {field("w", "Width")}
            <Button
              variant="ghost"
              size="icon"
              type="button"
              aria-label="Swap width and height"
              onClick={() => put({ w: h, h: w, unit })}
            >
              <ArrowLeftRight size={14} strokeWidth={1.5} absoluteStrokeWidth />
            </Button>
            {field("h", "Height")}
          </div>
          <div className="flex items-center justify-between gap-3">
            <SegmentedControl
              label="Unit"
              items={units}
              value={unit}
              onChange={(u) => put({ w: fromPx(px.w, u), h: fromPx(px.h, u), unit: u })}
            />
            <Button type="submit" variant="primary" disabled={!ok}>
              Create
            </Button>
          </div>
          <p role="status" className="h-4 text-fg-muted text-xs tabular-nums">
            {ok
              ? unit !== "px" && `${px.w} × ${px.h} pixels`
              : `From ${fromPx(MIN, unit)} to ${fromPx(MAX, unit)} ${unit} a side`}
          </p>
        </div>
        <span className="flex shrink-0 items-end sm:h-31">
          <Sheet {...(ok ? px : FIRST)} className="transition-[width,height]" />
        </span>
      </form>
      {before.length > 0 && (
        <ul aria-label="Sizes you used" className={`${row} min-w-0 sm:flex-1`}>
          {before.map((s) => (
            <Begin
              key={`${s.w} ${s.h} ${s.unit}`}
              name={`${s.w} × ${s.h}`}
              note={s.unit}
              onClick={() => go(s)}
            >
              <Sheet w={inPx(s.w, s.unit)} h={inPx(s.h, s.unit)} />
            </Begin>
          ))}
        </ul>
      )}
    </div>
  );
}
