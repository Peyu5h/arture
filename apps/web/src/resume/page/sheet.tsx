import type { Laid, Piece, Ref } from "@arture/resume";
import { cn } from "@arture/ui";
import { memo } from "react";
import { family } from "./fonts";

type Zone = Ref & { x: number; y: number; w: number; h: number };
const keyOf = (r: Ref) => `${r.section}/${r.item ?? ""}`;

// where on a page each thing of the form stands
export function zonesOf(pieces: readonly Piece[]): Zone[] {
  const zones = new Map<string, Zone>();
  for (const p of pieces) {
    if (p.t !== "text" || !p.ref) continue;
    const top = p.y - p.size;
    const was = zones.get(keyOf(p.ref));
    const [x, y] = [Math.min(was?.x ?? p.x, p.x), Math.min(was?.y ?? top, top)];
    const right = Math.max(was ? was.x + was.w : 0, p.x + p.w);
    const low = Math.max(was ? was.y + was.h : 0, p.y + p.size * 0.35);
    zones.set(keyOf(p.ref), { ...p.ref, x, y, w: right - x, h: low - y });
  }
  return [...zones.values()];
}

// one page as it will be in the pdf
export const Sheet = memo(function Sheet({
  laid,
  page,
  chosen,
  onPick,
  className,
}: {
  laid: Laid;
  page: number;
  chosen?: Ref | null | undefined;
  onPick?: (r: Ref) => void;
  className?: string;
}) {
  const { pieces } = laid.pages[page]!;
  return (
    <svg
      viewBox={`0 0 ${laid.w} ${laid.h}`}
      className={cn(
        "block bg-white [font-kerning:normal] [text-rendering:geometricPrecision]",
        className,
      )}
      role="img"
      aria-label={`Page ${page + 1} of ${laid.pages.length}`}
    >
      {pieces.map((p, i) =>
        p.t === "box" ? (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: drawn anew each time
            key={i}
            x={p.x}
            y={p.y}
            width={p.w}
            height={p.h}
            rx={p.round}
            fill={p.color}
          />
        ) : (
          <text
            // biome-ignore lint/suspicious/noArrayIndexKey: drawn anew each time
            key={i}
            x={p.x}
            y={p.y}
            fontSize={p.size}
            fill={p.color}
            letterSpacing={p.track}
            style={{ fontFamily: family(p.font), whiteSpace: "pre" }}
          >
            {p.text}
          </text>
        ),
      )}
      {onPick &&
        zonesOf(pieces).map((z) => (
          // biome-ignore lint/a11y/noStaticElementInteractions: the form is the way in for keys
          <rect
            key={keyOf(z)}
            data-zone={keyOf(z)}
            x={z.x - 5}
            y={z.y - 3}
            width={z.w + 10}
            height={z.h + 6}
            rx={3}
            onClick={() => onPick(z)}
            className={cn(
              "cursor-pointer fill-transparent stroke-transparent hover:stroke-[#9a9a9a]",
              chosen && keyOf(chosen) === keyOf(z) && "fill-[#00000008] stroke-[#9a9a9a]",
            )}
            strokeWidth={0.75}
          />
        ))}
    </svg>
  );
});
