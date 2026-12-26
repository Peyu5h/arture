import { withGroup } from "@arture/video";
import type { Session } from "../session";
import { drag } from "./drag";
import type { TimelineView } from "./view";

type Press = { clientX: number; clientY: number };

// a press on an empty lane goes there, and a drag chooses every clip it touches
export function enclose(
  e: Press & { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean },
  session: Session,
  view: TimelineView,
  mark: HTMLElement,
) {
  const { tl, player } = session;
  const more = e.shiftKey || e.metaKey || e.ctrlKey;
  const kept = more ? tl.selected : [];
  const home = mark.parentElement!;
  const on = (p: Press) => {
    const { left, top } = home.getBoundingClientRect();
    return { x: p.clientX - left, y: p.clientY - top };
  };
  // counted from the lanes, which may scroll away under the pointer
  const from = on(e);
  drag(
    e,
    {
      click() {
        if (more) return;
        tl.select([]);
        player.seek(Math.floor(view.frameAt(e.clientX)));
      },
      move(ev) {
        const to = on(ev);
        const box = {
          left: Math.min(from.x, to.x),
          top: Math.min(from.y, to.y),
          right: Math.max(from.x, to.x),
          bottom: Math.max(from.y, to.y),
        };
        mark.hidden = false;
        Object.assign(mark.style, {
          left: `${box.left}px`,
          top: `${box.top}px`,
          width: `${box.right - box.left}px`,
          height: `${box.bottom - box.top}px`,
        });
        const { left, top } = home.getBoundingClientRect();
        const met = [...home.querySelectorAll<HTMLElement>("[data-clip]")].filter((el) => {
          const b = el.getBoundingClientRect();
          return (
            b.left - left < box.right &&
            b.right - left > box.left &&
            b.top - top < box.bottom &&
            b.bottom - top > box.top
          );
        });
        const all = withGroup(
          session.tl.store,
          met.map((el) => el.dataset.clip!),
        );
        tl.select([...new Set([...kept, ...all])]);
      },
      end() {
        mark.hidden = true;
      },
    },
    view,
  );
}

// pressing the ruler puts the playhead there and carries it along
export function scrub(e: Press, session: Session, view: TimelineView) {
  const { player } = session;
  const resume = player.getState().playing;
  if (resume) player.pause();
  const go = (ev: Press) => player.seek(Math.floor(view.frameAt(ev.clientX)));
  const done = () => {
    if (resume) void player.play();
  };
  go(e);
  drag(e, { move: go, end: done, click: done }, view);
}
