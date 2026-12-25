import { type Clip, type TimelineOpInput, type VisualClip, valueAt } from "@arture/video";
import type { Box } from "@/editor/geometry";
import { snapBox, union } from "@/editor/snap";
import { headIn } from "../playhead";
import type { Session } from "../session";
import { drag } from "../timeline/drag";
import { boundsOf, changed, type Fit, RAD, type Spot, spotOf, valueNow } from "./geometry";

const NEAR = 6;
// lines something has met while it is moved, in css pixels from the frame's corner
export type Guides = { x?: number | undefined; y?: number | undefined };
export interface Board {
  session: Session;
  fit: Fit;
  // the frame's corner on the page
  left: number;
  top: number;
  // null once nothing is being moved
  guides: (g: Guides | null) => void;
}
type Press = { clientX: number; clientY: number };
type Change = Map<string, Partial<Clip>>;

// follows a press, shows each step and writes the last one as one edit
export function follow(
  e: Press,
  { session, guides }: Board,
  label: string,
  step: (ev: PointerEvent) => Change,
  click?: () => void,
) {
  let now: Change = new Map();
  drag(e, {
    ...(click && { click }),
    move(ev) {
      guides({});
      now = step(ev);
      session.show({ clips: now });
    },
    end(ok) {
      guides(null);
      if (!ok) return session.show(null);
      session.apply(
        label,
        [...now].map(([id, props]): TimelineOpInput => ({ op: "update", id, props })),
      );
    },
  });
}

// the frame, its thirds and everything else on show
function lines({ fit }: Board, others: readonly Spot[]): Box[] {
  const at = (x: number, y: number) => ({ x, y, w: 0, h: 0 });
  return [
    { x: 0, y: 0, w: fit.w, h: fit.h },
    at(fit.w / 3, fit.h / 3),
    at((fit.w * 2) / 3, (fit.h * 2) / 3),
    ...others.map(boundsOf),
  ];
}

export function carry(
  e: Press,
  board: Board,
  clips: readonly VisualClip[],
  others: readonly Spot[],
  click: () => void,
) {
  const { session, fit, guides } = board;
  const from = clips.map((c) => ({
    clip: c,
    x: valueNow(session, c, "x"),
    y: valueNow(session, c, "y"),
  }));
  const box = union(clips.map((c) => boundsOf(spotOf(session, c, fit))))!;
  const targets = lines(board, others);
  const step = (ev: PointerEvent): Change => {
    let [dx, dy] = [ev.clientX - e.clientX, ev.clientY - e.clientY];
    // shift keeps to one direction
    if (ev.shiftKey) [dx, dy] = Math.abs(dx) > Math.abs(dy) ? [dx, 0] : [0, dy];
    const free = ev.ctrlKey || ev.metaKey;
    const met = free ? null : snapBox({ ...box, x: box.x + dx, y: box.y + dy }, targets, NEAR);
    guides({ x: met?.vx, y: met?.hy });
    dx += met?.dx ?? 0;
    dy += met?.dy ?? 0;
    return new Map(
      from.map(({ clip, x, y }) => [
        clip.id,
        changed(session, clip, { x: Math.round(x + dx / fit.k), y: Math.round(y + dy / fit.k) }),
      ]),
    );
  };
  follow(e, board, "Move", step, click);
}

export function scaleBy(e: Press, board: Board, clip: VisualClip, s: Spot) {
  const from = (p: Press) => Math.hypot(p.clientX - board.left - s.x, p.clientY - board.top - s.y);
  const was = valueNow(board.session, clip, "scale");
  const start = Math.max(8, from(e));
  follow(e, board, "Resize", (ev) => {
    const scale = Math.min(20, Math.max(0.02, (was * from(ev)) / start));
    // exactly full size is what people aim for
    const near = clip.type !== "text" && Math.abs(scale - 1) < 0.02;
    const to = near ? 1 : Math.round(scale * 1000) / 1000;
    return new Map([[clip.id, changed(board.session, clip, { scale: to })]]);
  });
}

export function turn(e: Press, board: Board, clip: VisualClip, s: Spot) {
  const angle = (p: Press) =>
    Math.atan2(p.clientY - board.top - s.y, p.clientX - board.left - s.x) / RAD;
  const start = angle(e);
  follow(e, board, "Rotate", (ev) => {
    let to = s.turn + angle(ev) - start;
    // the short way round from where it was
    to -= Math.round((to - s.turn) / 360) * 360;
    const quarter = Math.round(to / 45) * 45;
    if (ev.shiftKey) to = Math.round(to / 15) * 15;
    else if (Math.abs(to - quarter) < 3) to = quarter;
    return new Map([[clip.id, changed(board.session, clip, { rotation: Math.round(to) })]]);
  });
}

// the arrow keys; presses that follow each other closely are one step to undo
let resting = 0;
export function settle(session: Session) {
  if (!resting) return;
  clearTimeout(resting);
  resting = 0;
  session.tl.history.endGroup();
}
export function nudge(session: Session, clips: readonly VisualClip[], dx: number, dy: number) {
  if (resting) clearTimeout(resting);
  else session.tl.history.beginGroup();
  session.apply(
    "Move",
    clips.map((c) => {
      const at = headIn(session, c);
      const [x, y] = [valueAt(c, "x", at) + dx, valueAt(c, "y", at) + dy];
      return { op: "update", id: c.id, props: changed(session, c, { x, y }) };
    }),
  );
  resting = window.setTimeout(() => settle(session), 800);
}
