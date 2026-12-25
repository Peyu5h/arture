import { cn, NumberField } from "@arture/ui";
import { type Clip, endOf } from "@arture/video";
import { Clock, Gauge, MoveHorizontal } from "lucide-react";
import type { Session } from "../session";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

// a ramp up, or down for the way out
const Ramp = ({ down }: { down?: boolean }) => (
  <svg viewBox="0 0 12 12" aria-hidden className={cn("size-3", down && "-scale-x-100")}>
    <path d="M1.5 10.5 10.5 2v8.5z" fill="none" stroke="currentColor" strokeLinejoin="round" />
  </svg>
);

export function Timing({ session, clip, fps }: { session: Session; clip: Clip; fps: number }) {
  const frames = (s: number) => Math.max(0, Math.round(s * fps));
  const { store } = session.tl;
  // on the main track what follows a clip stays against its end, as when it is trimmed
  const joined =
    clip.trackId === store.tracks("visual")[0]?.id &&
    store.clips(clip.trackId).some((c) => c.start === endOf(clip));
  const speed = `Speed, 1 is as ${clip.type === "caption" ? "timed" : "filmed"}`;
  return (
    <div className="grid grid-cols-2 gap-1">
      <div title="Starts at, in seconds">
        <NumberField
          label="Starts at, in seconds"
          glyph={<MoveHorizontal {...ic} size={12} />}
          value={clip.start / fps}
          step={0.1}
          min={0}
          onCommit={(s) => session.apply("Move", [{ op: "move", id: clip.id, start: frames(s) }])}
        />
      </div>
      <div title="Length, in seconds">
        <NumberField
          label="Length, in seconds"
          glyph={<Clock {...ic} size={12} />}
          value={clip.dur / fps}
          step={0.1}
          min={1 / fps}
          onCommit={(s) =>
            session.apply("Trim", [
              { op: "trim", id: clip.id, edge: "end", to: clip.start + frames(s) },
            ])
          }
        />
      </div>
      {(["fadeIn", "fadeOut"] as const).map((side) => {
        const label = `${side === "fadeIn" ? "Fade in" : "Fade out"}, in seconds`;
        return (
          <div key={side} title={label}>
            <NumberField
              label={label}
              glyph={<Ramp down={side === "fadeOut"} />}
              value={Math.min(clip[side], clip.dur) / fps}
              step={0.1}
              min={0}
              max={(clip.dur - (side === "fadeIn" ? clip.fadeOut : clip.fadeIn)) / fps}
              onCommit={(s) =>
                session.apply("Fade", [{ op: "update", id: clip.id, props: { [side]: frames(s) } }])
              }
            />
          </div>
        );
      })}
      {"speed" in clip && (
        <div title={speed}>
          <NumberField
            label={speed}
            glyph={<Gauge {...ic} size={12} />}
            value={clip.speed}
            step={0.25}
            min={0.25}
            max={4}
            onCommit={(speed) =>
              session.apply("Speed", [{ op: "speed", id: clip.id, speed, ripple: joined }])
            }
          />
        </div>
      )}
    </div>
  );
}
