import type { ApplyResult, OpError, Origin } from "@arture/engine";
import { isTmpId } from "@arture/schema";
import { TimelineBatch, type TimelineOp } from "./ops";
import { isFree, nextFree } from "./place";
import {
  type Asset,
  Clip,
  type ClipType,
  endOf,
  kindOf,
  PROJECT_ID,
  Project,
  type Track,
  type TrackKind,
} from "./schema";
import type { Timeline } from "./timeline";

type Step = { ok: true } | { ok: false; error: string };
type Ids = Record<string, string>;
const fail = (error: string): Step => ({ ok: false, error });
const OK: Step = { ok: true };

// the only way the document changes; one batch is one undo step
export function applyOps(
  tl: Timeline,
  input: unknown,
  opts: { origin?: Origin; ids?: Ids } = {},
): ApplyResult {
  const parsed = TimelineBatch.safeParse(input);
  if (!parsed.success)
    return { applied: 0, errors: [{ index: -1, message: issues(parsed.error) }], ids: {} };
  const ids = opts.ids ?? {};
  const errors: OpError[] = [];
  let applied = 0;
  const filled = new Set(used(tl));
  tl.transact(() => {
    parsed.data.ops.forEach((op, index) => {
      const r = applyOne(tl, op, ids);
      if (r.ok) applied++;
      else errors.push({ index, message: r.error });
    });
    prune(tl, filled);
  }, opts.origin ?? "ai");
  return { applied, errors, ids };
}

const used = (tl: Timeline) =>
  tl.store.tracks().flatMap((t) => (tl.store.clips(t.id).length ? [t.id] : []));

// a track this batch emptied goes away, unless it is the last of its kind
function prune(tl: Timeline, filled: Set<string>) {
  for (const id of filled) {
    const t = tl.store.track(id);
    if (t && !tl.store.clips(id).length && tl.store.tracks(t.kind).length > 1) tl.remove(id);
  }
}

function applyOne(tl: Timeline, op: TimelineOp, ids: Ids): Step {
  const { store } = tl;
  const real = (id: string) => (isTmpId(id) ? (ids[id] ?? id) : id);
  const claim = (as: string | undefined) => {
    const id = tl.newId();
    if (as) ids[as] = id;
    return id;
  };

  switch (op.op) {
    case "add": {
      const raw = typeof op.props.asset === "string" ? real(op.props.asset) : undefined;
      const asset = raw ? store.asset(raw) : undefined;
      if (op.type !== "text" && asset?.kind !== op.type)
        return fail(`${op.type} clips need props.asset, the id of a ${op.type} in the project`);
      const available = asset ? sourceFrames(asset, store.project.fps) : 0;
      const start = Number(op.props.in ?? 0);
      const dur =
        op.dur ??
        (available ? available - start : store.project.fps * (op.type === "text" ? 3 : 5));
      const track = op.trackId
        ? store.track(real(op.trackId))
        : usualTrack(tl, op.type, op.start, dur);
      if (op.trackId && !track) return fail(`track ${op.trackId} does not exist`);
      const taken = track ? store.clips(track.id) : [];
      const clip = Clip.safeParse({
        ...op.props,
        ...(raw && { asset: raw }),
        id: "new",
        type: op.type,
        trackId: track?.id ?? "new",
        start: op.trackId || op.insert ? op.start : nextFree(taken, op.start, dur),
        dur,
      });
      if (!clip.success) return fail(`invalid ${op.type} clip: ${issues(clip.error)}`);
      const extra = unknownProps(op.props, clip.data);
      if (extra) return fail(extra);
      if ("in" in clip.data) {
        const last = clip.data.in + dur;
        if (last > available)
          return fail(`the source has ${available} frames; in plus dur asks for ${last}`);
      }
      const r = track ? settle(tl, clip.data, track, op.insert) : OK;
      if (!r.ok) return r;
      const trackId = track?.id ?? newTrack(tl, tl.newId(), kindOf(op.type), tl.indexFor()!);
      tl.write({ ...clip.data, trackId, id: claim(op.as) });
      return OK;
    }
    case "add_track": {
      const index = tl.indexFor(position(op.at, real));
      if (!index) return fail("add_track: the track to sit beside does not exist");
      newTrack(tl, claim(op.as), op.kind, index);
      return OK;
    }
    case "add_asset":
      if (!store.has(op.asset.id)) tl.write(op.asset);
      return OK;
    case "delete_asset":
      if (!store.asset(op.id)) return fail(`media ${op.id} does not exist`);
      for (const c of [...store.allClips()]) if ("asset" in c && c.asset === op.id) tl.remove(c.id);
      tl.remove(op.id);
      return OK;
    case "project": {
      const next = Project.safeParse({ ...store.project, ...op.props, id: PROJECT_ID });
      if (!next.success) return fail(`invalid project: ${issues(next.error)}`);
      if (next.data.fps !== store.project.fps) return fail("fps cannot change once set");
      tl.patch(PROJECT_ID, next.data);
      return OK;
    }
    case "track":
    case "move_track":
    case "delete_track": {
      const track = store.track(real(op.id));
      if (!track) return fail(`track ${op.id} does not exist`);
      if (op.op === "track") tl.patch(track.id, op.props);
      else if (op.op === "move_track") {
        const index = tl.indexFor(position(op.to, real), track.id);
        if (!index) return fail("move_track: the track to sit beside does not exist");
        tl.patch(track.id, { index });
      } else {
        if (store.tracks(track.kind).length < 2)
          return fail(`the last ${track.kind} track cannot be deleted`);
        for (const c of store.clips(track.id)) tl.remove(c.id);
        tl.remove(track.id);
      }
      return OK;
    }
    case "close_gap": {
      const clips = store.clips(real(op.trackId));
      if (clips.some((c) => c.start <= op.at && op.at < endOf(c)))
        return fail(`there is a clip at frame ${op.at}, not a gap`);
      const next = clips.find((c) => c.start > op.at);
      if (!next) return fail(`no clip after frame ${op.at}`);
      const from = Math.max(0, ...clips.filter((c) => endOf(c) <= op.at).map(endOf));
      shift(tl, clips, next.start, from - next.start);
      return OK;
    }
  }

  const clip = store.clip(real(op.id));
  if (!clip) return fail(`clip ${op.id} does not exist`);
  const siblings = store.clips(clip.trackId);

  switch (op.op) {
    case "update": {
      const bad = Object.keys(op.props).filter((k) => FROZEN.has(k));
      if (bad.length) return fail(`cannot update ${bad.join(", ")}; use move, trim or add`);
      const next = Clip.safeParse({ ...clip, ...op.props });
      if (!next.success) return fail(issues(next.error));
      const extra = unknownProps(op.props, next.data);
      if (extra) return fail(extra);
      tl.patch(clip.id, op.props);
      return OK;
    }
    case "move": {
      const track = store.track(op.trackId ? real(op.trackId) : clip.trackId);
      if (!track) return fail(`track ${op.trackId} does not exist`);
      let start = op.start;
      // reordering on one track closes the place the clip leaves, so nothing else moves apart
      if (op.insert && track.id === clip.trackId) {
        shift(tl, siblings, endOf(clip), -clip.dur, clip.id);
        if (start >= endOf(clip)) start -= clip.dur;
      }
      const r = settle(tl, { ...clip, trackId: track.id, start }, track, op.insert);
      if (!r.ok) {
        if (op.insert) for (const c of siblings) tl.patch(c.id, { start: c.start });
        return r;
      }
      tl.patch(clip.id, { trackId: track.id, start });
      return OK;
    }
    case "trim":
      return trim(tl, clip, siblings, op);
    case "split": {
      if (op.at <= clip.start || op.at >= endOf(clip))
        return fail(`frame ${op.at} is not inside ${op.id} (${clip.start} to ${endOf(clip)})`);
      const left = op.at - clip.start;
      tl.patch(clip.id, { dur: left });
      tl.write({
        ...clip,
        id: claim(op.as),
        start: op.at,
        dur: clip.dur - left,
        ...("in" in clip && { in: clip.in + left }),
      });
      return OK;
    }
    case "delete":
      tl.remove(clip.id);
      if (op.ripple) shift(tl, siblings, endOf(clip), -clip.dur, clip.id);
      return OK;
    case "duplicate":
      tl.write({
        ...clip,
        id: claim(op.as),
        start: nextFree(siblings, endOf(clip), clip.dur),
      });
      return OK;
  }
}

const FROZEN = new Set(["id", "type", "trackId", "start", "dur", "in", "asset"]);

// the schema drops keys it does not know, so they are named instead of reported as done
function unknownProps(props: Record<string, unknown>, clip: Clip) {
  const extra = Object.keys(props).filter((k) => !(k in clip) && props[k] != null);
  return extra.length ? `unknown prop ${extra.join(", ")} for a ${clip.type} clip` : null;
}

export function sourceFrames(asset: Asset, fps: number) {
  // the epsilon keeps 3.0000001 s and 2.9999999 s at the same length
  return asset.kind === "image" ? 0 : Math.max(1, Math.floor(asset.seconds * fps + 1e-3));
}

// video and pictures go to the back track; words and sound take the first free layer, if any
function usualTrack(tl: Timeline, type: ClipType, start: number, dur: number) {
  const tracks = tl.store.tracks(kindOf(type));
  if (type === "video" || type === "image") return tracks[0];
  return (type === "text" ? tracks.slice(1) : tracks).find((t) =>
    isFree(tl.store.clips(t.id), start, dur),
  );
}

function newTrack(tl: Timeline, id: string, kind: TrackKind, index: string) {
  tl.write({ id, type: "track", kind, index, muted: false, hidden: false });
  return id;
}

// checks a clip fits where it is going, making room first when inserting
function settle(tl: Timeline, clip: Clip, track: Track, insert = false): Step {
  if (track.kind !== kindOf(clip.type))
    return fail(`${clip.type} clips cannot go on the ${track.kind} track ${track.id}`);
  const others = tl.store.clips(track.id).filter((c) => c.id !== clip.id);
  if (insert) {
    if (others.some((c) => c.start < clip.start && endOf(c) > clip.start))
      return fail(`frame ${clip.start} is inside a clip; insert at a cut or split it first`);
    const next = others.find((c) => c.start >= clip.start);
    if (next) shift(tl, others, clip.start, Math.max(0, endOf(clip) - next.start));
    return OK;
  }
  const hit = others.find((c) => c.start < endOf(clip) && endOf(c) > clip.start);
  return hit
    ? fail(`frames ${clip.start} to ${endOf(clip)} overlap clip ${hit.id} on track ${track.id}`)
    : OK;
}

function shift(tl: Timeline, clips: readonly Clip[], from: number, by: number, skip?: string) {
  if (!by) return;
  for (const c of clips)
    if (c.start >= from && c.id !== skip) tl.patch(c.id, { start: Math.max(0, c.start + by) });
}

function trim(
  tl: Timeline,
  clip: Clip,
  siblings: readonly Clip[],
  op: Extract<TimelineOp, { op: "trim" }>,
): Step {
  const asset = "in" in clip ? tl.store.asset(clip.asset) : undefined;
  const source = asset ? sourceFrames(asset, tl.store.project.fps) : Number.POSITIVE_INFINITY;
  const used = "in" in clip ? clip.in : 0;
  const end = endOf(clip);
  if (op.edge === "end") {
    const next = siblings.find((c) => c.start >= end && c.id !== clip.id);
    const room = op.ripple || !next ? Number.POSITIVE_INFINITY : next.start;
    const to = Math.max(clip.start + 1, Math.min(op.to, room, clip.start + source - used));
    tl.patch(clip.id, { dur: to - clip.start });
    if (op.ripple) shift(tl, siblings, end, to - end, clip.id);
    return OK;
  }
  const before = siblings.filter((c) => endOf(c) <= clip.start && c.id !== clip.id).at(-1);
  // a picture has no frames before its first one, only empty track
  const floor = "in" in clip ? clip.start - used : 0;
  const room = op.ripple || !before ? 0 : endOf(before);
  const to = Math.min(end - 1, Math.max(op.to, floor, room));
  const by = to - clip.start;
  tl.patch(clip.id, {
    dur: clip.dur - by,
    ...("in" in clip && { in: used + by }),
    ...(!op.ripple && { start: to }),
  });
  if (op.ripple) shift(tl, siblings, end, -by, clip.id);
  return OK;
}

function position<T>(at: T, real: (id: string) => string): T {
  if (typeof at !== "object" || at === null) return at;
  return Object.fromEntries(Object.entries(at).map(([k, v]) => [k, real(String(v))])) as T;
}

const issues = (e: { issues: { path: PropertyKey[]; message: string }[] }) =>
  e.issues.map((i) => `${i.path.join(".")} ${i.message}`.trim()).join("; ");
