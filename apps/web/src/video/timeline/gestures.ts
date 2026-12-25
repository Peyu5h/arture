import {
  type Clip,
  captionsOf,
  endOf,
  isFree,
  kindOf,
  NEW_TRACK,
  nearestCut,
  nearestFree,
  snap,
  sourceFrames,
  type TimelineOpInput,
  type TrackKind,
  trimmed,
} from "@arture/video";
import { choose } from "../choose";
import type { Session } from "../session";
import { drag } from "./drag";
import type { TimelineView } from "./view";

const NEAR = 8;

type Press = { clientX: number; clientY: number };

// every place an edge likes to stop: other clips' edges, the playhead and the start
function* points(session: Session, skip: ReadonlySet<string>) {
  yield 0;
  yield session.player.frame;
  for (const c of session.tl.store.allClips())
    if (!skip.has(c.id)) {
      yield c.start;
      yield endOf(c);
    }
}

export function snapped(
  session: Session,
  view: TimelineView,
  edges: number[],
  skip: ReadonlySet<string>,
  free: boolean,
) {
  const { snap: on, scale } = view.getState();
  return on && !free ? snap(edges, points(session, skip), NEAR / scale) : null;
}

export interface Landing {
  trackId: string;
  start: number;
  insert: boolean;
  guide?: number;
}

// where something `dur` long would land if let go here: a free place, or a cut to push open
export function landing(
  session: Session,
  view: TimelineView,
  o: {
    kind: TrackKind;
    start: number;
    dur: number;
    at: Press;
    skip: ReadonlySet<string>;
    free: boolean;
  },
): Landing {
  const rows = view
    .rows()
    .filter((r) => r.dataset.kind === o.kind && r.dataset.track !== NEW_TRACK);
  const inRow = rows.find((r) => {
    const b = r.getBoundingClientRect();
    return o.at.clientY >= b.top && o.at.clientY < b.bottom;
  });
  const hit = snapped(session, view, [o.start, o.start + o.dur], o.skip, o.free);
  const start = Math.max(0, Math.round(o.start + (hit?.by ?? 0)));
  const guide = hit && start === Math.round(o.start + hit.by) ? { guide: hit.at } : {};
  // captions have one track, and pushing later ones along would part them from what is said
  if (o.kind === "caption") {
    const trackId = rows[0]!.dataset.track!;
    const at = nearestFree(session.tl.store.clips(trackId), start, o.dur, new Set(o.skip));
    return { trackId, start: at, insert: false, ...(at === start && guide) };
  }
  if (!inRow) {
    // pictures stack upwards and sound downwards, so past that end is a new track
    const box = (o.kind === "visual" ? rows[0] : rows.at(-1))?.getBoundingClientRect();
    const past =
      !box || (o.kind === "visual" ? o.at.clientY < box.top : o.at.clientY >= box.bottom);
    if (past) return { trackId: NEW_TRACK, start, insert: false, ...guide };
  }
  const row = inRow ?? (o.kind === "visual" ? rows.at(-1) : rows[0])!;
  const trackId = row.dataset.track!;
  const others = session.tl.store.clips(trackId).filter((c) => !o.skip.has(c.id));
  if (isFree(others, start, o.dur)) return { trackId, start, insert: false, ...guide };
  return { trackId, start: nearestCut(others, view.frameAt(o.at.clientX)), insert: true };
}

// presses on a clip select it; moving far enough starts to carry the selection
export function dragClip(
  e: Press & { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean },
  session: Session,
  view: TimelineView,
  id: string,
) {
  const { tl } = session;
  const was = tl.selected;
  if (e.shiftKey || e.metaKey || e.ctrlKey) {
    tl.select(was.includes(id) ? was.filter((x) => x !== id) : [...was, id]);
    return;
  }
  if (!was.includes(id)) tl.select([id]);
  const clips = tl.selected.flatMap((x) => tl.store.clip(x) ?? []);
  const grabbed = view.frameAt(e.clientX);
  const click = () => choose(session, id);
  if (clips.length > 1) return dragMany(e, session, view, clips, grabbed, click);

  const clip = clips[0];
  if (!clip) return;
  const skip = new Set([clip.id]);
  let to: Landing | null = null;
  drag(
    e,
    {
      click,
      move(ev) {
        const wanted = clip.start + view.frameAt(ev.clientX) - grabbed;
        to = landing(session, view, {
          kind: kindOf(clip.type),
          start: wanted,
          dur: clip.dur,
          at: ev,
          skip,
          free: ev.ctrlKey || ev.metaKey,
        });
        // over a full track the clip hangs where the pointer is and a line shows the cut it will open
        const start = to.insert ? Math.max(0, Math.round(wanted)) : to.start;
        session.show({
          clips: new Map([[clip.id, { start, trackId: to.trackId }]]),
          ...(to.trackId === NEW_TRACK && { newTrack: kindOf(clip.type) }),
          ...(to.insert && { insert: { trackId: to.trackId, at: to.start } }),
          ...(to.guide !== undefined && { guide: to.guide }),
        });
      },
      end(ok) {
        if (!ok || !to) return session.show(null);
        session.apply("Move", moveOps(clip, to));
      },
    },
    view,
  );
}

function moveOps(clip: Clip, to: Landing): TimelineOpInput[] {
  if (to.trackId === NEW_TRACK)
    return [
      { op: "add_track", as: "tmp_track", kind: clip.type === "audio" ? "audio" : "visual" },
      { op: "move", id: clip.id, trackId: "tmp_track", start: to.start },
    ];
  return [
    {
      op: "move",
      id: clip.id,
      trackId: to.trackId,
      start: to.start,
      ...(to.insert && { insert: true }),
    },
  ];
}

// several clips keep their tracks and distances, and stop where one of them would hit another clip
function dragMany(
  e: Press,
  session: Session,
  view: TimelineView,
  clips: Clip[],
  grabbed: number,
  click: () => void,
) {
  const { store } = session.tl;
  const skip = new Set(clips.map((c) => c.id));
  const first = Math.min(...clips.map((c) => c.start));
  let by = 0;
  const fits = (d: number) =>
    first + d >= 0 && clips.every((c) => isFree(store.clips(c.trackId), c.start + d, c.dur, skip));
  drag(
    e,
    {
      click,
      move(ev) {
        const wanted = Math.max(-first, view.frameAt(ev.clientX) - grabbed);
        const edges = clips.flatMap((c) => [c.start + wanted, endOf(c) + wanted]);
        const hit = snapped(session, view, edges, skip, ev.ctrlKey || ev.metaKey);
        const next = Math.round(wanted + (hit?.by ?? 0));
        const ok = fits(next);
        if (ok) by = next;
        session.show({
          clips: new Map(clips.map((c) => [c.id, { start: c.start + by }])),
          ...(ok && hit && { guide: hit.at }),
        });
      },
      end(ok) {
        // the ones in front go first, so they are out of the way of the ones behind
        const order = [...clips].sort((a, b) => (by > 0 ? b.start - a.start : a.start - b.start));
        if (!ok || !by) return session.show(null);
        session.apply(
          "Move",
          order.map((c) => ({ op: "move", id: c.id, start: c.start + by })),
        );
      },
    },
    view,
  );
}

export function dragEdge(
  e: Press,
  session: Session,
  view: TimelineView,
  id: string,
  edge: "start" | "end",
) {
  const { store } = session.tl;
  const clip = store.clip(id);
  if (!clip) return;
  session.tl.select([id]);
  const asset = "in" in clip ? store.asset(clip.asset) : undefined;
  const source = asset ? sourceFrames(asset, store.project.fps) : Number.POSITIVE_INFINITY;
  const from = edge === "start" ? clip.start : endOf(clip);
  const siblings = store.clips(clip.trackId);
  const main = clip.trackId === store.tracks("visual")[0]?.id;
  // on the main track a closed cut stays closed: the rest follows, so trimming leaves no black
  const joined =
    edge === "end"
      ? siblings.some((c) => c.start === from)
      : !from || siblings.some((c) => endOf(c) === from);
  const ripple = joined && main;
  // what the last clip loses at its end, the captions lose too
  const last = main && edge === "end" && siblings.at(-1)?.id === id;
  const offset = from - view.frameAt(e.clientX);
  const skip = new Set([id]);
  let to = from;
  drag(
    e,
    {
      move(ev) {
        const wanted = view.frameAt(ev.clientX) + offset;
        const hit = snapped(session, view, [wanted], skip, ev.ctrlKey || ev.metaKey);
        const aim = Math.round(wanted + (hit?.by ?? 0));
        const next = trimmed(clip, edge, aim, siblings, source, ripple);
        const by = next.dur - clip.dur;
        to = edge === "start" ? from - by : from + by;
        // a front edge moving in stays under the pointer and closes up once let go
        const closing = ripple && edge === "start" && by < 0;
        const clips = new Map<string, Partial<Clip>>([
          [id, closing ? { ...next, start: to } : next],
        ]);
        if (ripple && !closing)
          for (const c of [...siblings, ...captionsOf(session.tl)])
            if (c.start >= endOf(clip)) clips.set(c.id, { start: c.start + by });
        session.show({ clips, ...(hit && to === aim && { guide: hit.at }) });
        // the stage shows the frame the cut will fall on
        const shown = clips.get(id) as Pick<Clip, "start" | "dur">;
        if (clip.type !== "audio")
          session.player.look(edge === "start" ? shown.start : endOf(shown) - 1);
      },
      end(ok) {
        if (ok && to !== from)
          session.apply("Trim", [
            { op: "trim", id, edge, to, ripple: ripple || (last && to < from) },
          ]);
        else session.show(null);
        session.player.look(null);
      },
    },
    view,
  );
}

// pressing the ruler or an empty lane puts the playhead there and carries it along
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
