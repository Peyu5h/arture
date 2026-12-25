import {
  type Asset,
  type CaptionClip,
  type Clip,
  captionsOf,
  endOf,
  nextFree,
  type TimelineOpInput,
} from "@arture/video";
import { reveal } from "./add-media";
import type { Ctx } from "./commands";
import { cutOf, setTransition } from "./transitions";

export const some = (c: Ctx) => c.session.tl.selected.length > 0;
export const chosen = ({ session }: Ctx) =>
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
export function remove(c: Ctx, keepGap = false) {
  const main = mainTrack(c);
  c.session.apply(
    "Delete",
    chosen(c).map((x) => ({
      op: "delete",
      id: x.id,
      ripple: !keepGap && x.trackId === main,
    })),
  );
}

let copied: { clips: Clip[]; assets: Asset[] } | null = null;
export function copy(c: Ctx) {
  const clips = chosen(c);
  if (!clips.length) return;
  const ids = new Set(clips.flatMap((x) => ("asset" in x ? [x.asset] : [])));
  copied = { clips, assets: c.session.tl.store.assets().filter((a) => ids.has(a.id)) };
}

export function paste({ session }: Ctx) {
  if (!copied) return;
  const { store } = session.tl;
  const from = Math.min(...copied.clips.map((c) => c.start));
  const at = session.player.frame;
  const ops: TimelineOpInput[] = copied.assets.map((asset) => ({ op: "add_asset", asset }));
  copied.clips.forEach((c, i) => {
    if (c.type === "caption") return;
    const { id: _, type, trackId, start, dur, ...rest } = c;
    // a transition comes along only with the clip it starts from
    const { transition, ...plain } =
      "transition" in rest ? rest : { ...rest, transition: undefined };
    const both = copied!.clips.some((o) => o.trackId === trackId && endOf(o) === start);
    const props = both && transition ? { ...plain, transition } : plain;
    const to = at + start - from;
    const free =
      store.track(trackId) &&
      store.clips(trackId).every((o) => endOf(o) <= to || o.start >= to + dur);
    ops.push({
      op: "add",
      as: `tmp_${i}`,
      type,
      start: to,
      dur,
      props,
      ...(free && { trackId }),
    });
  });
  const said = copied.clips.filter((c) => c.type === "caption");
  if (said.length)
    ops.push({ op: "add_captions", lines: linesAt(captionsOf(session.tl), said, at - from) });
  reveal(session, Object.values(session.apply("Paste", ops).ids));
}

// copied captions moved along, each to the first place there is room for it
function linesAt(taken: CaptionClip[], said: CaptionClip[], by: number) {
  const all = [...taken];
  return said.map((c) => {
    const start = nextFree(all, c.start + by, c.dur);
    all.push({ ...c, start });
    all.sort((a, b) => a.start - b.start);
    return { start, dur: c.dur, words: c.words };
  });
}

// the cuts on either side, for stepping through an edit; captions change too often to stop at
export function jump({ session }: Ctx, dir: 1 | -1) {
  const f = session.player.frame;
  const clips = [...session.tl.store.allClips()].filter((c) => c.type !== "caption");
  const edges = [0, ...clips.flatMap((c) => [c.start, endOf(c)])];
  const next = dir > 0 ? edges.filter((e) => e > f) : edges.filter((e) => e < f);
  if (next.length) session.player.seek(dir > 0 ? Math.min(...next) : Math.max(...next));
}

// the clip whose start is the cut to work on: a selected one's, or the nearest to the playhead
export function cutNear(c: Ctx) {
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
