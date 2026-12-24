import { clock } from "@arture/video";
import { RULER } from "./view";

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
