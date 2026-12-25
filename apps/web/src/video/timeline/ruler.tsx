import { cn, Input, Popover, PopoverContent, PopoverTrigger } from "@arture/ui";
import { clock } from "@arture/video";
import { Bookmark, Trash2 } from "lucide-react";
import { iconBtn } from "@/editor/toolbar";
import type { Session } from "../session";
import { usePlaying } from "../use-session";
import { drag } from "./drag";
import { RULER, type TimelineView } from "./view";

// marks are frames; labels never sit closer than this
const GAP = 84;
const SECONDS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];
const FRAMES = [1, 2, 5, 10, 15];

export function marks(scale: number, fps: number) {
  const steps = [...FRAMES.filter((f) => f < fps), ...SECONDS.map((s) => s * fps)];
  const major = steps.find((s) => s * scale >= GAP) ?? steps.at(-1)!;
  // five, four or two smaller marks between labels, whichever land on whole frames and have room
  const parts = [5, 4, 2].find((p) => major % p === 0 && (major / p) * scale >= 8) ?? 1;
  return { major, minor: major / parts };
}

export function label(frame: number, fps: number) {
  const f = frame % fps;
  return f ? `${f}f` : clock(frame / fps);
}

export function Ruler({
  scale,
  fps,
  from,
  to,
}: {
  scale: number;
  fps: number;
  from: number;
  to: number;
}) {
  const { major, minor } = marks(scale, fps);
  const out = [];
  for (let f = Math.floor(from / scale / minor) * minor; f * scale < to; f += minor) {
    const big = f % major === 0;
    out.push(
      <span
        key={f}
        className="absolute bottom-0 border-border-strong border-l pl-1 text-[10px] text-fg-subtle leading-none tabular-nums"
        style={{ left: f * scale, height: big ? RULER - 9 : 4 }}
      >
        {big && label(f, fps)}
      </span>,
    );
  }
  // clipped, or marks past the end would make room to scroll into
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      {out}
    </div>
  );
}

// the part that is played over and over, with ends to pull, and the markers
export function Marks({ session, view }: { session: Session; view: TimelineView }) {
  const { player, tl } = session;
  const { range, loop } = usePlaying(session);
  const { scale } = view.getState();
  const pull = (e: React.PointerEvent, side: "from" | "to") => {
    if (e.button || !range) return;
    e.stopPropagation();
    const before = range;
    drag(
      e,
      {
        move(ev) {
          const at = Math.round(view.frameAt(ev.clientX));
          const from = side === "from" ? Math.max(0, Math.min(at, range.to - 1)) : range.from;
          const to = side === "to" ? Math.min(player.end, Math.max(at, range.from + 1)) : range.to;
          player.setRange({ from, to });
        },
        end: (ok) => ok || player.setRange(before),
      },
      view,
    );
  };
  return (
    <>
      {range && (
        <div
          data-range
          className={cn(
            "pointer-events-none absolute inset-y-0 border-fg-muted border-x-2 bg-a-5",
            !loop && "opacity-50",
          )}
          style={{ left: range.from * scale, width: (range.to - range.from) * scale }}
        >
          {(["from", "to"] as const).map((side) => (
            <span
              key={side}
              className={cn(
                "pointer-events-auto absolute inset-y-0 w-3 cursor-ew-resize touch-none",
                side === "from" ? "-left-1.5" : "-right-1.5",
              )}
              onPointerDown={(e) => pull(e, side)}
            />
          ))}
        </div>
      )}
      {tl.store.project.markers.map((m) => (
        <Marker key={m.at} session={session} at={m.at} name={m.name} left={m.at * scale} />
      ))}
    </>
  );
}

function Marker({
  session,
  at,
  name,
  left,
}: {
  session: Session;
  at: number;
  name: string;
  left: number;
}) {
  const label = name || "Marker";
  const set = (label: string, name: string | null) =>
    session.apply(label, [{ op: "marker", at, name }]);
  return (
    <Popover>
      <PopoverTrigger
        data-marker={at}
        aria-label={`${label}, at ${clock(at / session.tl.store.project.fps)}`}
        title={label}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => session.player.seek(at)}
        className="group absolute bottom-0 -ml-1.5 flex h-4 items-center rounded-[2px] focus-visible:outline-2 focus-visible:outline-ring"
        style={{ left }}
      >
        <Bookmark
          size={12}
          strokeWidth={1.5}
          absoluteStrokeWidth
          fill="currentColor"
          aria-hidden
          className="text-fg"
        />
        {name && (
          <span className="ml-0.5 max-w-24 truncate rounded-[2px] bg-surface px-0.5 text-[10px]">
            {name}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent className="flex items-center gap-1 p-1">
        <Input
          aria-label="Name of the marker"
          placeholder="Name it"
          defaultValue={name}
          maxLength={80}
          onBlur={(e) => e.target.value !== name && set("Name marker", e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className="h-7 w-40"
        />
        <button
          type="button"
          aria-label="Remove marker"
          title="Remove marker"
          onClick={() => set("Remove marker", null)}
          className={cn(iconBtn, "size-7")}
        >
          <Trash2 size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
        </button>
      </PopoverContent>
    </Popover>
  );
}
