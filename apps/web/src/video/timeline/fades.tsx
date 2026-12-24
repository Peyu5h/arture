import { cn } from "@arture/ui";
import type { Clip } from "@arture/video";
import type { Session } from "../session";
import { drag } from "./drag";
import type { TimelineView } from "./view";

const SIDES = ["fadeIn", "fadeOut"] as const;
type Side = (typeof SIDES)[number];

function dragFade(
  e: { clientX: number; clientY: number },
  session: Session,
  view: TimelineView,
  clip: Clip,
  side: Side,
) {
  session.tl.select([clip.id]);
  const most = clip.dur - (side === "fadeIn" ? clip.fadeOut : clip.fadeIn);
  const was = Math.min(clip[side], clip.dur);
  const grabbed = view.frameAt(e.clientX);
  let to = was;
  drag(
    e,
    {
      move(ev) {
        const by = (view.frameAt(ev.clientX) - grabbed) * (side === "fadeIn" ? 1 : -1);
        to = Math.round(Math.max(0, Math.min(most, was + by)));
        session.show({ clips: new Map([[clip.id, { [side]: to }]]) });
      },
      end(ok) {
        if (ok && to !== was)
          session.apply("Fade", [{ op: "update", id: clip.id, props: { [side]: to } }]);
        else session.show(null);
      },
    },
    view,
  );
}

// a slope over the part that fades, with a handle at its top; the inspector is the way by key
export function Fades({
  session,
  view,
  clip,
  scale,
  selected,
  room,
}: {
  session: Session;
  view: TimelineView;
  clip: Clip;
  scale: number;
  selected: boolean;
  // enough width for the handles
  room: boolean;
}) {
  return SIDES.map((side) => {
    const width = Math.min(clip[side], clip.dur) * scale;
    const at = side === "fadeIn" ? "left" : "right";
    return (
      <span key={side} aria-hidden>
        {width > 0 && (
          <span
            className="pointer-events-none absolute inset-y-0"
            style={{
              [at]: 0,
              width,
              background: `linear-gradient(to bottom ${side === "fadeIn" ? "right" : "left"}, rgb(0 0 0 / 0.6) 50%, transparent calc(50% + 1px))`,
            }}
          />
        )}
        {room && (
          <span
            data-fade={side}
            onPointerDown={(e) => {
              if (e.button || (e.pointerType === "touch" && !selected)) return;
              e.stopPropagation();
              dragFade(e, session, view, clip, side);
            }}
            className={cn(
              "absolute top-0 z-10 grid h-3 w-3.5 cursor-ew-resize place-items-center opacity-0 transition-opacity duration-(--duration-fast) before:size-2 before:rounded-full before:border before:border-black/60 before:bg-white group-hover:opacity-100",
              selected && "opacity-100",
            )}
            style={{ [at]: Math.max(0, width - 7) }}
          />
        )}
      </span>
    );
  });
}
