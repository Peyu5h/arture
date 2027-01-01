import type { ApplyResult, OpError, Origin } from "@arture/engine";
import { isTmpId } from "@arture/schema";
import { captionsWithout, closeUp } from "../captions/follow";
import { captionStep, isCaptionOp } from "../captions/steps";
import { isClipOp } from "./clip-ops";
import { clipStep } from "./clip-steps";
import type { Keys, Prop } from "./keys";
import { TimelineBatch, type TimelineOp } from "./ops";
import { nextFree } from "./place";
import { Clip, endOf, kindOf, PROJECT_ID, Project } from "./schema";
import { framesFrom, sourceAt, sourceFrames } from "./source";
import {
  fail,
  first,
  insertAt,
  joins,
  lead,
  newTrack,
  OK,
  part,
  prune,
  respeed,
  room,
  type Step,
  shift,
  split,
  trim,
  used,
  usualTrack,
} from "./steps";
import type { Timeline } from "./timeline";
import { type Pairs, touching } from "./transition";

type Ids = Record<string, string>;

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
  const joined = joins(tl);
  // copies made in one batch belong together, apart from what they were made of
  const copies = new Map<string, string[]>();
  tl.transact(() => {
    parsed.data.ops.forEach((op, index) => {
      const r = applyOne(tl, op, ids, joined, copies);
      if (r.ok) applied++;
      else errors.push({ index, message: r.error });
    });
    for (const made of copies.values()) {
      const group = made.length > 1 ? tl.newId() : undefined;
      if (group) for (const id of made) tl.patch(id, { group });
    }
    prune(tl, filled);
    part(tl, joined);
  }, opts.origin ?? "ai");
  return { applied, errors, ids };
}

function applyOne(
  tl: Timeline,
  op: TimelineOp,
  ids: Ids,
  joined: Pairs,
  copies: Map<string, string[]>,
): Step {
  const { store } = tl;
  const real = (id: string) => (isTmpId(id) ? (ids[id] ?? id) : id);
  const claim = (as?: string) => {
    const id = tl.newId();
    if (as) ids[as] = id;
    return id;
  };
  if (isCaptionOp(op)) return captionStep(tl, op, { real, claim });
  if (isClipOp(op)) return clipStep(tl, op, { real, claim, joined });

  switch (op.op) {
    case "add": {
      const raw = typeof op.props.asset === "string" ? real(op.props.asset) : undefined;
      const asset = raw ? store.asset(raw) : undefined;
      const drawn = op.type === "text" || op.type === "shape";
      // the sound of a video can be a clip of its own
      const suits = asset?.kind === op.type || (op.type === "audio" && asset?.sound);
      if (!drawn && !suits)
        return fail(`${op.type} clips need props.asset, the id of a ${op.type} in the project`);
      const available = asset && !op.props.still ? sourceFrames(asset, store.project.fps) : 0;
      const start = Number(op.props.in ?? 0);
      const dur =
        op.dur ??
        (available
          ? framesFrom(available, { in: start, speed: Number(op.props.speed ?? 1) })
          : store.project.fps * (drawn ? 3 : 5));
      const track = op.trackId
        ? store.track(real(op.trackId))
        : usualTrack(tl, op.type, op.start, dur);
      if (op.trackId && !track) return fail(`track ${op.trackId} does not exist`);
      if (track?.locked) return fail(`track ${op.trackId ?? track.id} is locked`);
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
        const last = Math.ceil(sourceAt(clip.data, endOf(clip.data)) - 1e-6);
        if (available && last > available)
          return fail(`the source has ${available} frames; in plus dur asks for ${last}`);
      }
      if (track) {
        const r = room(clip.data, track, taken, op.insert);
        if (!r.ok) return r;
        if (r.by) insertAt(tl, taken, { trackId: track.id, from: null, at: op.start, by: r.by });
      }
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
        if (track.kind !== "caption" && store.tracks(track.kind).length < 2)
          return fail(`the last ${track.kind} track cannot be deleted`);
        for (const c of store.clips(track.id)) tl.remove(c.id);
        tl.remove(track.id);
      }
      return OK;
    }
    case "close_gap": {
      if (store.track(real(op.trackId))?.locked) return fail(`track ${op.trackId} is locked`);
      const clips = store.clips(real(op.trackId));
      if (clips.some((c) => c.start <= op.at && op.at < endOf(c)))
        return fail(`there is a clip at frame ${op.at}, not a gap`);
      const next = clips.find((c) => c.start > op.at);
      if (!next) return fail(`no clip after frame ${op.at}`);
      const from = Math.max(0, ...clips.filter((c) => endOf(c) <= op.at).map(endOf));
      shift(tl, clips, next.start, from - next.start);
      lead(tl, next.trackId, (all) => closeUp(all, from, next.start));
      return OK;
    }
  }

  const clip = store.clip(real(op.id));
  if (!clip) return fail(`clip ${op.id} does not exist`);
  if (store.track(clip.trackId)?.locked) return fail(`${op.id} is on a locked track`);
  const siblings = store.clips(clip.trackId);

  switch (op.op) {
    case "update": {
      const bad = Object.keys(op.props).filter((k) => FROZEN.has(k));
      if (bad.length) return fail(`cannot update ${bad.join(", ")}; use move, trim, speed or add`);
      // null takes an optional prop away, since undefined does not survive json
      const next = Clip.safeParse(
        Object.fromEntries(Object.entries({ ...clip, ...op.props }).filter(([, v]) => v !== null)),
      );
      if (!next.success) return fail(issues(next.error));
      const extra = unknownProps(op.props, next.data);
      if (extra) return fail(extra);
      const led = Object.keys(op.props).filter((p) => (next.data.keys as Keys)?.[p as Prop]);
      if (led.length)
        return fail(`${led.join(", ")} follows its keys; change keys, or remove them`);
      if (op.props.transition) {
        if (!touching(siblings, siblings.indexOf(clip)))
          return fail(`no clip touches the start of ${op.id}, so there is nothing to change from`);
        joined.delete(clip.id);
      }
      tl.patch(clip.id, op.props);
      return OK;
    }
    case "move": {
      const track = store.track(op.trackId ? real(op.trackId) : clip.trackId);
      if (!track) return fail(`track ${op.trackId} does not exist`);
      if (track.locked) return fail(`track ${op.trackId} is locked`);
      // reordering on one track closes the place the clip leaves, so nothing else moves apart
      const from = op.insert && track.id === clip.trackId ? clip : null;
      const closed = (t: number) => (from && t >= endOf(from) ? t - from.dur : t);
      const start = closed(op.start);
      const others = store
        .clips(track.id)
        .filter((c) => c.id !== clip.id)
        .map((c) => ({ ...c, start: closed(c.start) }));
      const r = room({ ...clip, trackId: track.id, start }, track, others, op.insert);
      if (!r.ok) return r;
      if (op.insert) insertAt(tl, others, { trackId: track.id, from, at: start, by: r.by });
      tl.patch(clip.id, { trackId: track.id, start });
      return OK;
    }
    case "trim":
      return trim(tl, clip, siblings, op);
    case "split":
      return split(tl, clip, op.at, claim(op.as), joined);
    case "speed":
      return respeed(tl, clip, siblings, op.speed, op.ripple);
    case "delete":
      tl.remove(clip.id);
      if (!op.ripple) return OK;
      shift(tl, siblings, endOf(clip), -clip.dur, clip.id);
      lead(tl, clip.trackId, (all) => captionsWithout(all, [[clip.start, endOf(clip)]]));
      return OK;
    case "duplicate": {
      const id = claim(op.as);
      const start = nextFree(siblings, endOf(clip), clip.dur);
      tl.write({ ...first(clip), group: undefined, id, start });
      if (clip.group) copies.set(clip.group, [...(copies.get(clip.group) ?? []), id]);
      return OK;
    }
  }
}

const FROZEN = new Set(["id", "type", "trackId", "start", "dur", "in", "asset", "speed"]);

// the schema drops keys it does not know, so they are named instead of reported as done
function unknownProps(props: Record<string, unknown>, clip: Clip) {
  const extra = Object.keys(props).filter((k) => !(k in clip) && props[k] != null);
  return extra.length ? `unknown prop ${extra.join(", ")} for a ${clip.type} clip` : null;
}

function position<T>(at: T, real: (id: string) => string): T {
  if (typeof at !== "object" || at === null) return at;
  return Object.fromEntries(Object.entries(at).map(([k, v]) => [k, real(String(v))])) as T;
}

const issues = (e: { issues: { path: PropertyKey[]; message: string }[] }) =>
  e.issues.map((i) => `${i.path.join(".")} ${i.message}`.trim()).join("; ");
