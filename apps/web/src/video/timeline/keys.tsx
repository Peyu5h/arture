import { cn } from "@arture/ui";
import { type Clip, clock, keyTimes, retimed, unkeyed } from "@arture/video";
import type { Session } from "../session";
import { drag } from "./drag";
import { snapped } from "./gestures";
import type { TimelineView, ViewState } from "./view";

const SIZE = 9;

type Props = {
  session: Session;
  view: TimelineView;
  clip: Clip;
};

function dragKey(
  e: { clientX: number; clientY: number },
  { session, view, clip }: Props,
  at: number,
) {
  const grabbed = view.frameAt(e.clientX);
  let to = at;
  const look = () => {
    session.tl.select([clip.id]);
    session.player.seek(clip.start + to);
  };
  drag(
    e,
    {
      click: look,
      move(ev) {
        const wanted = clip.start + at + view.frameAt(ev.clientX) - grabbed;
        const hit = snapped(session, view, [wanted], new Set(), ev.ctrlKey || ev.metaKey);
        to = within(clip, Math.round(wanted + (hit?.by ?? 0)) - clip.start);
        session.show({ clips: new Map([[clip.id, retimed(clip, at, to)]]) });
      },
      end(ok) {
        if (ok && to !== at) set(session, clip, "Move key", retimed(clip, at, to));
        else session.show(null);
      },
    },
    view,
  );
}

const within = (clip: Clip, at: number) => Math.max(0, Math.min(clip.dur - 1, at));
const set = (session: Session, clip: Clip, label: string, props: Partial<Clip>) =>
  session.apply(label, [{ op: "update", id: clip.id, props }]);

// a diamond for every time a clip has keys; one stands for all the values set there
export function KeyMarks({
  session,
  view,
  clip,
  name,
  state: { scale, from, to },
  height,
}: Props & { name: string; state: ViewState; height: number }) {
  const { fps } = session.tl.store.project;
  // above the sound on a filmstrip, near the bottom of anything lower
  const top = (height > 50 ? height - 23 : height - 8) - SIZE / 2;
  // the ones at either end stay whole inside the clip
  const left = (at: number) =>
    clip.start * scale + Math.max(1, Math.min(clip.dur * scale - SIZE - 2, at * scale - SIZE / 2));
  const seen = (at: number) => {
    const x = (clip.start + at) * scale;
    return at >= 0 && at < clip.dur && x >= from && x <= to;
  };
  return keyTimes(clip).map(
    (at, i) =>
      seen(at) && (
        <button
          // biome-ignore lint/suspicious/noArrayIndexKey: its place in line, so focus stays on a key that moves
          key={i}
          type="button"
          data-key={at}
          aria-label={`Key at ${clock((clip.start + at) / fps)}, frame ${at}, ${name}`}
          onPointerDown={(e) => {
            if (e.button) return;
            e.stopPropagation();
            dragKey(e, { session, view, clip }, at);
          }}
          onKeyDown={(e) => {
            const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (by) {
              const next = within(clip, at + by * (e.shiftKey ? 10 : 1));
              // the arrows would step onto a neighbour and swallow it
              if (next !== at && !keyTimes(clip).includes(next))
                set(session, clip, "Move key", retimed(clip, at, next));
            } else if (e.key === "Delete" || e.key === "Backspace")
              set(session, clip, "Remove key", unkeyed(clip, at));
            else if (e.key === "Enter") {
              session.tl.select([clip.id]);
              session.player.seek(clip.start + at);
            } else return;
            e.preventDefault();
          }}
          className={cn(
            "absolute z-10 rotate-45 touch-none rounded-[1px] border border-black/60 bg-white hover:bg-selection focus-visible:bg-selection focus-visible:outline-2 focus-visible:outline-ring",
            session.tl.selected.includes(clip.id) && "bg-selection",
          )}
          style={{ left: left(at), top, width: SIZE, height: SIZE }}
        />
      ),
  );
}
