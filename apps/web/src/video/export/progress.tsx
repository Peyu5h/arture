import { Button } from "@arture/ui";
import { clock } from "@arture/video";
import type { Codecs } from "@arture/video/export";
import { canShade } from "@arture/video/media";

const NAMES: Record<string, string> = {
  avc: "H.264",
  vp9: "VP9",
  av1: "AV1",
  aac: "AAC",
  opus: "Opus",
};

export type State =
  | { at: "idle" }
  | { at: "busy"; part: number; since: number }
  | { at: "failed"; error: string };

// only says something when the file would not be the usual H.264 and AAC
export function Notes({ codecs }: { codecs: Codecs | null }) {
  if (!codecs) return null;
  if (!codecs.video)
    return (
      <p role="alert" className="text-xs">
        This browser cannot encode video at this size. Try a smaller one, or open the project in a
        current Chrome or Edge.
      </p>
    );
  const { video, audio } = codecs;
  const odd = [
    video !== "avc" && `${NAMES[video]} picture`,
    audio && audio !== "aac" && `${NAMES[audio]} sound`,
  ].filter(Boolean);
  if (!audio)
    return (
      <p className="text-[11px] text-fg-muted">
        This browser cannot encode sound, so the file will be silent.
      </p>
    );
  if (!canShade())
    return (
      <p className="text-[11px] text-fg-muted">
        Graphics acceleration is off in this browser, so effects, looks and green screens are left
        out.
      </p>
    );
  if (!odd.length) return null;
  return (
    <p className="text-[11px] text-fg-muted">
      This browser will write {odd.join(" and ")}. Some players, like QuickTime, may not open it.
      Chrome on Windows or Mac writes H.264 and AAC, which play everywhere.
    </p>
  );
}

export function Progress({
  state,
  onCancel,
}: {
  state: Extract<State, { at: "busy" }>;
  // none for what is over in a moment
  onCancel: (() => void) | null;
}) {
  const spent = (performance.now() - state.since) / 1000;
  // the first moments say little about how long the rest will take
  const left = spent > 2 && state.part > 0.03 ? (spent / state.part) * (1 - state.part) : null;
  const percent = Math.round(state.part * 100);
  return (
    <div className="space-y-3">
      <div className="flex justify-between text-xs">
        <span>Exporting</span>
        <span className="text-fg-muted tabular-nums">
          {left === null ? "" : `${clock(left)} left, `}
          {percent}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Export"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1 overflow-hidden rounded-full bg-surface-active"
      >
        <div className="h-full bg-accent" style={{ width: `${state.part * 100}%` }} />
      </div>
      <p className="text-[11px] text-fg-subtle">Keep this tab open until it is done.</p>
      {onCancel && (
        <Button className="w-full" onClick={onCancel}>
          Cancel
        </Button>
      )}
    </div>
  );
}
