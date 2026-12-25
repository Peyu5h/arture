import { cn } from "@arture/ui";
import type { ReactNode } from "react";
import type { Size } from "@/lib/presets";
import { BLEED, ratioOf, sizeText } from "@/lib/presets";

// every sheet has about the same area, so a banner and a story weigh the same in a row
export function fit(w: number, h: number, k = 1) {
  const zoom = Math.min(Math.sqrt((9200 * k * k) / (w * h)), (168 * k) / w, (124 * k) / h);
  return { width: Math.round(w * zoom), height: Math.round(h * zoom) };
}

const line = "absolute border-current border-dashed opacity-35";
// what an app puts over the page: words and buttons, the length of a video, the round portrait
const OVER = {
  story: (
    <>
      <span className={cn(line, "inset-x-0 top-[13%] border-t")} />
      <span className={cn(line, "inset-x-0 bottom-[18%] border-t")} />
    </>
  ),
  video: (
    <span className="absolute right-[4%] bottom-[7%] h-[13%] w-[17%] rounded-[1px] border border-current opacity-35" />
  ),
  cover: (
    <span className="absolute -bottom-px left-[6%] h-[46%] overflow-hidden">
      <span className="block aspect-square h-[200%] rounded-full border border-current opacity-35" />
    </span>
  ),
};

// a blank page in its true proportions; it lights up when pointed at
export function Sheet({
  w,
  h,
  over,
  trim,
  zoom,
  className,
  children,
}: Pick<Size, "w" | "h" | "over"> & {
  // how much of the width is trimmed off on each side
  trim?: number | undefined;
  zoom?: number;
  className?: string;
  children?: ReactNode;
}) {
  const size = fit(w, h, zoom);
  return (
    <span
      style={size}
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden border border-border-control bg-surface-raised text-fg-subtle tabular-nums transition-colors duration-(--duration-fast) group-hover:border-fg group-hover:bg-white group-hover:text-zinc-600 group-focus-visible:border-fg group-active:bg-zinc-100",
        className,
      )}
    >
      {over && OVER[over]}
      {trim && (
        <span
          className="absolute border border-current border-dashed opacity-50"
          style={{ inset: Math.max(3, Math.round(trim * size.width)) }}
        />
      )}
      {children ?? <span className="relative text-2xs">{ratioOf(w, h)}</span>}
    </span>
  );
}

// a way to begin: its sheet stands on the same line as its neighbours, the words under it
export function Begin({
  name,
  note,
  onClick,
  children,
  ...rest
}: {
  name: string;
  note?: string;
  onClick: () => void;
  children: ReactNode;
  "aria-pressed"?: boolean;
}) {
  return (
    <li className="shrink-0 snap-start">
      <button
        type="button"
        onClick={onClick}
        className="group flex min-w-18 flex-col items-start gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"
        {...rest}
      >
        <span aria-hidden className="contents">
          {children}
        </span>
        <span className="block whitespace-nowrap">
          <span className="block font-medium text-sm">{name}</span>
          {note && <span className="block text-fg-muted text-xs tabular-nums">{note}</span>}
        </span>
      </button>
    </li>
  );
}

// sheets side by side: wrapped where there is room, one line to swipe through on a phone
export const row =
  "-mx-6 flex snap-x scroll-px-6 items-end gap-x-5 overflow-x-auto px-6 py-1 sm:mx-0 sm:flex-wrap sm:gap-x-7 sm:gap-y-7 sm:overflow-visible sm:px-0";

export function BlankSheet({
  size,
  zoom,
  bleed,
  onPick,
}: {
  size: Size;
  zoom?: number;
  bleed?: boolean | undefined;
  onPick: (s: Size) => void;
}) {
  const trim = bleed && size.print && (size.print.unit === "mm" ? BLEED : 0.125) / size.print.w;
  return (
    <Begin name={size.name} note={sizeText(size)} onClick={() => onPick(size)}>
      <Sheet {...size} trim={trim || undefined} {...(zoom && { zoom })} />
    </Begin>
  );
}
