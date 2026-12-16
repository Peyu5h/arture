import { cn } from "@arture/ui";
import type { CSSProperties, ReactNode } from "react";

// sizes are cqw of the board, so the whole scene scales as one picture
export const on = (t: number, at: number) => ({ "data-on": t >= at ? "" : undefined });
export const span = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));

export function Frame({
  t,
  a,
  b,
  ok,
  label,
  meta,
  box,
  children,
  className,
}: {
  t: number;
  a: number;
  b: number;
  ok: number;
  label: string;
  meta: string;
  box: readonly [number, number, number, number];
  children: ReactNode;
  className?: string;
}) {
  const [x, y, w, h] = box;
  const live = t >= a && t < b;
  return (
    <div
      className="bit absolute"
      {...on(t, 4.4)}
      style={{ left: `${x}cqw`, top: `${y}cqw`, width: `${w}cqw`, height: `${h}cqw` }}
    >
      <p className="absolute inset-x-0 -top-[1.4cqw] flex justify-between font-mono text-[0.72cqw] text-fg-subtle">
        <span className={cn(live && "text-fg")}>{label}</span>
        <span className={cn(t >= ok && "text-success")}>{t >= ok ? "Approved" : meta}</span>
      </p>
      <div
        className={cn(
          "relative size-full overflow-hidden rounded-[0.25cqw] transition-[outline-color] duration-300",
          t < a && "board-empty",
          className,
        )}
        style={{ outline: `0.14cqw solid ${live ? "var(--selection)" : "transparent"}` }}
      >
        {children}
      </div>
    </div>
  );
}

export function BrandCard({ t }: { t: number }) {
  const reading = t >= 3.4 && t < 4.4;
  return (
    <div
      className="absolute flex flex-col gap-[0.9cqw] rounded-[0.25cqw] border border-border bg-surface p-[1cqw] transition-[outline-color] duration-300"
      style={{
        left: "3cqw",
        top: "33cqw",
        width: "19cqw",
        outline: `0.14cqw solid ${reading ? "var(--selection)" : "transparent"}`,
      }}
    >
      <p className="flex justify-between font-mono text-[0.72cqw] text-fg-subtle">
        <span>Brand kit</span>
        <span>Studio Lumen</span>
      </p>
      <div className="flex gap-[0.5cqw]">
        {["#f2ede4", "#141210", "#e5482a", "#dfe94a"].map((c) => (
          <span
            key={c}
            className="h-[2.2cqw] flex-1 rounded-[0.2cqw] ring-1 ring-a-5"
            style={{ background: c }}
          />
        ))}
      </div>
      <p className="flex items-baseline justify-between text-[0.85cqw] text-fg-muted">
        <span className="font-display text-[1.3cqw] text-fg">Instrument Serif</span>
        <span>Geist</span>
      </p>
    </div>
  );
}

export function PosterArt({ t }: { t: number }) {
  return (
    <div className="absolute inset-0 bg-[#141210]">
      <div className="bit-wipe absolute inset-0 bg-[#f2ede4]" {...on(t, 4.8)} />
      <span
        className="bit-pop absolute top-[3cqw] right-[2cqw] size-[7cqw] rounded-full bg-[#e5482a]"
        {...on(t, 5.3)}
      />
      <p className="absolute top-[1.4cqw] left-[1.4cqw] font-mono text-[0.6cqw] text-[#141210] uppercase tracking-widest">
        <span className="bit inline-block" {...on(t, 5.6)}>
          Studio Lumen · 2027
        </span>
      </p>
      <div className="absolute top-[7.5cqw] left-[1.4cqw] font-display text-[#141210] text-[3.4cqw] leading-[0.9]">
        {["Design", "week", "Mumbai"].map((w, i) => (
          <span key={w} className="bit block" {...on(t, 5.8 + i * 0.18)}>
            {i === 1 ? <em>{w}</em> : w}
          </span>
        ))}
      </div>
      <p
        className="bit absolute bottom-[3.6cqw] left-[1.4cqw] text-[0.75cqw] text-[#141210]/75"
        {...on(t, 6.4)}
      >
        Talks and open studios · 14 to 18 Feb
      </p>
      <span
        className="bit-pop absolute bottom-[1.4cqw] left-[1.4cqw] rounded-[0.2cqw] bg-[#141210] px-[0.8cqw] py-[0.35cqw] font-medium text-[#dfe94a] text-[0.7cqw]"
        {...on(t, 6.9)}
      >
        Get passes
      </span>
    </div>
  );
}

export function DeckArt({ t }: { t: number }) {
  const bars = [62, 38, 80, 54, 92];
  return (
    <div className="absolute inset-0 grid grid-cols-[1.1fr_1fr] gap-[1.4cqw] bg-[#1c1a17] p-[1.6cqw] text-[#f2ede4]">
      <div className="flex flex-col gap-[0.7cqw]">
        <p
          className="bit font-mono text-[0.6cqw] text-[#dfe94a] uppercase tracking-widest"
          {...on(t, 7.8)}
        >
          Design week 2027
        </p>
        <p className="bit font-display text-[2cqw] leading-none" {...on(t, 7.9)}>
          Five days of open studios
        </p>
        {["40 talks across 3 venues", "12 studios open to the public", "Free for students"].map(
          (l, i) => (
            <p
              key={l}
              className="bit flex items-center gap-[0.5cqw] text-[0.78cqw] text-[#f2ede4]/70"
              {...on(t, 8.3 + i * 0.3)}
            >
              <span className="size-[0.4cqw] rounded-full bg-[#e5482a]" />
              {l}
            </p>
          ),
        )}
      </div>
      <div className="flex items-end gap-[0.6cqw] border-[#f2ede4]/15 border-b pb-[0.2cqw]">
        {bars.map((h, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed chart
            key={i}
            className="flex-1 origin-bottom rounded-t-[0.15cqw] bg-[#f2ede4]/85 transition-transform duration-700 ease-out last:bg-[#e5482a]"
            style={{
              height: `${h}%`,
              transform: `scaleY(${span(t, 9.3 + i * 0.1, 9.8 + i * 0.1)})`,
            }}
          />
        ))}
      </div>
      <span
        className="bit absolute top-[0.8cqw] right-[1cqw] font-mono text-[0.6cqw] text-[#f2ede4]/75"
        {...on(t, 9.9)}
      >
        1 / 3
      </span>
    </div>
  );
}

export function NoteArt({ t }: { t: number }) {
  const lines = [100, 92, 97, 60, 0, 95, 88, 72];
  return (
    <div className="absolute inset-0 bg-[#fbf9f4] p-[1.2cqw] text-[#141210]">
      <p
        className="bit font-mono text-[0.55cqw] text-[#141210]/75 uppercase tracking-widest"
        {...on(t, 10.6)}
      >
        For release · 2 Feb
      </p>
      <p className="bit mt-[0.4cqw] font-display text-[1.35cqw] leading-tight" {...on(t, 10.7)}>
        Mumbai opens its studios
      </p>
      <div className="mt-[0.8cqw] flex flex-col gap-[0.45cqw]">
        {lines.map((w, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed lines
            key={i}
            className="h-[0.42cqw] rounded-full bg-[#141210]/20"
            style={{ width: `${w * span(t, 11 + i * 0.18, 11.25 + i * 0.18)}%` }}
          />
        ))}
      </div>
    </div>
  );
}

const ROWS = [
  ["Venue, Bandra", "1,40,000"],
  ["Print and signage", "62,000"],
  ["Speaker travel", "1,05,000"],
  ["Film crew", "78,000"],
  ["Tea and snacks", "35,000"],
];

export function SheetArt({ t }: { t: number }) {
  const cell = "border-border border-b border-r px-[0.6cqw] py-[0.42cqw]";
  return (
    <div className="absolute inset-0 bg-surface text-[0.78cqw] tabular-nums">
      <div className="grid grid-cols-[2.2cqw_1fr_9cqw] font-mono text-[0.62cqw] text-fg-subtle">
        {["", "A  Item", "B  Cost, ₹"].map((h) => (
          <span key={h} className={cn(cell, "bg-surface-raised")}>
            {h}
          </span>
        ))}
      </div>
      {ROWS.map(([item, cost], i) => (
        <div key={item} className="grid grid-cols-[2.2cqw_1fr_9cqw]">
          <span className={cn(cell, "font-mono text-[0.62cqw] text-fg-subtle")}>{i + 1}</span>
          <span className={cell}>
            <span className="bit inline-block" {...on(t, 13.2 + i * 0.35)}>
              {item}
            </span>
          </span>
          <span className={cn(cell, "text-right")}>
            <span className="bit inline-block" {...on(t, 13.35 + i * 0.35)}>
              {cost}
            </span>
          </span>
        </div>
      ))}
      <div
        className="grid grid-cols-[2.2cqw_1fr_9cqw] font-medium transition-colors duration-500"
        style={{
          background:
            t >= 15.2 ? "color-mix(in oklch, var(--selection) 18%, transparent)" : undefined,
        }}
      >
        <span className={cn(cell, "font-mono text-[0.62cqw] text-fg-subtle")}>6</span>
        <span className={cell}>
          <span className="bit inline-block" {...on(t, 15.2)}>
            Total
          </span>
        </span>
        <span className={cn(cell, "text-right")}>
          <span className="bit inline-block" {...on(t, 15.2)}>
            4,20,000
          </span>
        </span>
      </div>
    </div>
  );
}

export function ReelArt({ t }: { t: number }) {
  const play = span(t, 17.2, 18.6);
  return (
    <div className="absolute inset-0 flex flex-col bg-[#141210]">
      <div className="relative flex-1 overflow-hidden">
        <div
          className="bit absolute inset-0 bg-[#e5482a]"
          {...on(t, 16)}
          style={{ transform: `scale(${1.15 - play * 0.15})` } as CSSProperties}
        >
          <span className="absolute top-[22%] left-[18%] font-display text-[#141210] text-[2.4cqw] leading-[0.9]">
            Open
            <br />
            <em>studios</em>
          </span>
          <span className="absolute -right-[2cqw] -bottom-[2cqw] size-[8cqw] rounded-full bg-[#f2ede4]" />
        </div>
        <span
          className="bit-pop absolute bottom-[1cqw] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[0.2cqw] bg-[#141210]/85 px-[0.6cqw] py-[0.25cqw] text-[#f2ede4] text-[0.62cqw]"
          {...on(t, 16.6)}
        >
          5 days · 12 studios
        </span>
      </div>
      <div className="relative flex h-[3.2cqw] items-center gap-[0.25cqw] border-[#f2ede4]/10 border-t px-[0.5cqw]">
        {["#e5482a", "#f2ede4", "#dfe94a", "#e5482a"].map((c, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed clips
            key={i}
            className="bit h-[1.6cqw] flex-1 rounded-[0.12cqw] opacity-80"
            {...on(t, 16.2 + i * 0.25)}
            style={{ background: c }}
          />
        ))}
        <span
          className="absolute inset-y-[0.4cqw] w-[0.12cqw] bg-[#f2ede4]"
          style={{ left: `calc(0.5cqw + ${play} * (100% - 1cqw))`, opacity: t >= 17.2 ? 1 : 0 }}
        />
      </div>
    </div>
  );
}
