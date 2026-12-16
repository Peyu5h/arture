import { cn } from "@arture/ui";

// what each helper is visibly making; p is that helper's progress, 0..1
const ease = (p: number) => 1 - (1 - p) ** 3;

export function LayoutArt({ p }: { p: number }) {
  const k = ease(p);
  // scattered blocks settle onto a four column grid
  const blocks = [
    { from: [52, 8, 30], to: [8, 10, 84] },
    { from: [12, 46, 44], to: [8, 34, 60] },
    { from: [60, 62, 24], to: [8, 72, 36] },
  ];
  return (
    <div className="relative mx-auto aspect-4/5 h-full bg-[#141210]">
      {[25, 50, 75].map((x) => (
        <span
          key={x}
          className="absolute inset-y-0 w-px bg-[#dfe94a]"
          style={{ left: `${x}%`, opacity: 0.35 * k }}
        />
      ))}
      {blocks.map((b, i) => {
        const [fx, fy, fw] = b.from;
        const [tx, ty, tw] = b.to;
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed blocks
            key={i}
            className={cn("absolute h-[12%] rounded-[2px]", i ? "bg-[#f2ede4]/80" : "bg-brand")}
            style={{
              left: `${fx! + (tx! - fx!) * k}%`,
              top: `${fy! + (ty! - fy!) * k}%`,
              width: `${fw! + (tw! - fw!) * k}%`,
            }}
          />
        );
      })}
    </div>
  );
}

const OLD = "Five days of talks, studios and much more";
const NEW = "Five days, open doors";

export function CopyArt({ p }: { p: number }) {
  const strike = Math.min(1, p * 2);
  const typed = NEW.slice(0, Math.round(Math.max(0, p * 2 - 1) * NEW.length));
  return (
    <div className="flex h-full flex-col justify-center gap-2 px-1">
      <p className="relative w-fit text-fg-subtle text-xs">
        {OLD}
        <span
          className="absolute top-1/2 left-0 h-px bg-fg-muted"
          style={{ width: `${strike * 100}%` }}
        />
      </p>
      <p className="min-h-[2lh] font-display text-fg text-xl leading-tight">
        {typed}
        {p > 0 && p < 1 && <span className="board-caret" />}
      </p>
    </div>
  );
}

export function SpanishArt({ p, retry }: { p: number; retry: boolean }) {
  const line = retry
    ? "Cinco días, puertas abiertas"
    : "Cinco días de charlas, estudios abiertos y mucho más";
  const typed = line.slice(0, Math.round(p * line.length));
  return (
    <div className="flex h-full flex-col justify-center gap-2 px-1">
      <p className="text-fg-subtle text-xs">{NEW}</p>
      <p
        className={cn(
          "min-h-[2lh] font-display text-xl leading-tight",
          !retry && p >= 1 ? "text-warning-text" : "text-fg",
        )}
      >
        {typed}
        {p > 0 && p < 1 && <span className="board-caret" />}
      </p>
    </div>
  );
}

// story, square and banner frames land one after another
export function ResizeArt({ p }: { p: number }) {
  const frames = [
    { at: 0.2, cls: "h-[86%] aspect-9/16" },
    { at: 0.5, cls: "h-[52%] aspect-square" },
    { at: 0.8, cls: "h-[26%] aspect-3/1" },
  ];
  return (
    <div className="flex h-full items-end justify-center gap-2">
      {frames.map((f) => (
        <span
          key={f.cls}
          className={cn(
            "relative overflow-hidden rounded-[2px] bg-[#141210] ring-1 ring-border transition-[opacity,scale] duration-500",
            f.cls,
            p >= f.at ? "scale-100 opacity-100" : "scale-75 opacity-0",
          )}
        >
          <span className="absolute top-[14%] left-[12%] h-[10%] w-1/2 rounded-[1px] bg-brand" />
          <span className="absolute top-[34%] left-[12%] h-[8%] w-2/3 rounded-[1px] bg-[#f2ede4]/80" />
        </span>
      ))}
    </div>
  );
}
