import { type Clip, endOf } from "@arture/video";
import type { Ctx } from "./commands";
import { cutOf, setTransition } from "./transitions";

export const some = (c: Ctx) => c.session.tl.selected.length > 0;
export const chosen = ({ session }: Pick<Ctx, "session">) =>
  session.tl.selected.flatMap((id) => session.tl.store.clip(id) ?? []);

// the selected clips under the playhead, or else the main footage there
export function under(c: Ctx): Clip[] {
  const { tl, player } = c.session;
  const f = player.frame;
  const inside = (x: Clip) => x.start < f && f < endOf(x);
  const picked = chosen(c).filter(inside);
  if (picked.length) return picked;
  const hit = [...tl.store.tracks("visual"), ...tl.store.tracks("audio")]
    .map((t) => tl.store.clips(t.id).find(inside))
    .find((x) => x);
  return hit ? [hit] : [];
}

export function split(c: Ctx) {
  const { session } = c;
  const at = session.player.frame;
  const r = session.apply(
    "Split",
    under(c).map((x, i) => ({ op: "split", id: x.id, at, as: `tmp_${i}` })),
  );
  const made = Object.values(r.ids);
  if (made.length) session.tl.select(made);
}

export function trimTo(c: Ctx, edge: "start" | "end") {
  const { session } = c;
  const at = session.player.frame;
  const clips = under(c);
  // the captions over the main footage are trimmed with it
  const main = clips.some((x) => x.trackId === mainTrack(c));
  session.apply(
    "Trim",
    clips
      .filter((x) => !main || x.type !== "caption")
      .map((x) => ({ op: "trim", id: x.id, edge, to: at, ripple: x.type !== "caption" })),
  );
  if (edge === "start" && clips[0]) session.player.seek(clips[0].start);
}

// removing footage closes up the main track, so cutting out a mistake does not leave black
export const mainTrack = (c: Ctx) => c.session.tl.store.tracks("visual")[0]?.id;
export const onMain = (c: Ctx) => chosen(c).some((x) => x.trackId === mainTrack(c));
// `other` does with the gap what a track does not do by itself
export function remove(c: Ctx, other = false) {
  const main = mainTrack(c);
  c.session.apply(
    "Delete",
    chosen(c).map((x) => ({
      op: "delete",
      id: x.id,
      ripple: x.type !== "caption" && (x.trackId === main) !== other,
    })),
  );
}

// the cuts and markers on either side, for stepping through an edit; captions change too often to stop at
export function jump({ session }: Ctx, dir: 1 | -1) {
  const f = session.player.frame;
  const clips = [...session.tl.store.allClips()].filter((c) => c.type !== "caption");
  const marks = session.tl.store.project.markers.map((m) => m.at);
  const edges = [0, ...marks, ...clips.flatMap((c) => [c.start, endOf(c)])];
  const next = dir > 0 ? edges.filter((e) => e > f) : edges.filter((e) => e < f);
  if (next.length) session.player.seek(dir > 0 ? Math.min(...next) : Math.max(...next));
}

// the clip whose start is the cut to work on: a selected one's, or the nearest to the playhead
export function cutNear(c: Pick<Ctx, "session">) {
  const { session } = c;
  const f = session.player.frame;
  const all = [...session.tl.store.allClips()].sort(
    (a, b) => Math.abs(a.start - f) - Math.abs(b.start - f),
  );
  return [...chosen(c), ...all].find((x) => cutOf(session, x));
}

// adds one if there is none, and leaves the focus where it can be changed
export function transition(c: Ctx) {
  const clip = cutNear(c);
  if (!clip) return;
  const { session } = c;
  if (!cutOf(session, clip)?.join)
    setTransition(session, clip, {
      type: "crossfade",
      dur: Math.round(session.tl.store.project.fps / 2),
    });
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>(`[data-cut="${CSS.escape(clip.id)}"]`)?.focus(),
  );
}

// one end of the part that is played over and over; the other stays, or is the end of the edit
export function setRange({ session: { player } }: Ctx, side: "from" | "to") {
  const f = player.frame;
  const { from, to } = player.getState().range ?? { from: 0, to: player.end };
  const next = side === "from" ? { from: f, to } : { from, to: f };
  if (next.from < next.to) player.setRange(next);
  // past the other end, that end gives way
  else if (side === "from") player.setRange({ from: f, to: player.end });
  else if (f) player.setRange({ from: 0, to: f });
}
