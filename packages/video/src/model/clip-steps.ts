import type { ClipOp } from "./clip-ops";
import { placedAt, placedLike, scaleTo } from "./frame";
import { type Keys, type Prop, settled } from "./keys";
import { meanOf, rampBack } from "./ramp";
import { Clip, clipSpeed, endOf, type Footage, isFootage, PROJECT_ID } from "./schema";
import { framesFrom, sourceAt, sourceFrames } from "./source";
import { fail, insertAt, newTrack, OK, respeed, type Step, split, usualTrack } from "./steps";
import type { Timeline } from "./timeline";
import type { Pairs } from "./transition";

type Tools = {
  real: (id: string) => string;
  claim: (as?: string) => string;
  joined: Pairs;
};

const without = (c: Clip, props: readonly Prop[]) => {
  const left = Object.entries((c.keys ?? {}) as Keys).filter(([p]) => !props.includes(p as Prop));
  return left.length ? Object.fromEntries(left) : null;
};

export function clipStep(tl: Timeline, op: ClipOp, tools: Tools): Step {
  const { store } = tl;
  const { real, claim, joined } = tools;
  if (op.op === "marker") {
    const others = store.project.markers.filter((m) => m.at !== op.at);
    const next = op.name === null ? others : [...others, { at: op.at, name: op.name }];
    tl.patch(PROJECT_ID, { markers: next.sort((a, b) => a.at - b.at) });
    return OK;
  }
  if (op.op === "group" || op.op === "ungroup") {
    const ids = op.ids.map(real);
    const missing = ids.find((id) => !store.clip(id));
    if (missing) return fail(`clip ${missing} does not exist`);
    const group = op.op === "group" ? tl.newId() : null;
    for (const id of ids) tl.patch(id, { group });
    return OK;
  }
  const clip = store.clip(real(op.id));
  if (!clip) return fail(`clip ${op.id} does not exist`);
  if (op.op === "replace") return replace(tl, clip, real(op.asset));
  if (op.op === "reverse") return reverse(tl, clip, real(op.asset));
  if (!isFootage(clip)) return fail(`${op.op} is for videos and images, and ${op.id} is neither`);
  if (op.op === "place") {
    const asset = store.asset(clip.asset);
    if (!asset) return fail(`the file of ${op.id} is not in the project`);
    const now = placedAt(op.place, clip, asset, store.project);
    tl.patch(clip.id, { ...now, keys: without(clip, ["x", "y", "scale", "rotation"]) });
    return OK;
  }
  if (op.op === "turn") return turn(tl, clip, op.degrees);
  if (clip.type !== "video") return fail(`${op.op} is for videos`);
  if (op.op === "ramp") {
    if (clip.still) return fail(`${op.id} is held still`);
    tl.patch(clip.id, { ramp: op.points });
    if (!op.points) return OK;
    const speed = clipSpeed(meanOf(op.points));
    const step = respeed(tl, clip, store.clips(clip.trackId), speed, op.ripple);
    // whole frames rarely fit, and what is over would be lost a little more at every change
    const used = clip.dur * clip.speed;
    const { dur } = store.clip(clip.id)!;
    if (Math.abs(dur - used / speed) < 1) tl.patch(clip.id, { speed: used / dur });
    return step;
  }
  if (op.op === "freeze") {
    const { at, dur } = op;
    if (clip.still || at < clip.start || at >= endOf(clip))
      return fail(`frame ${at} is not inside a moving part of ${op.id}`);
    if (at > clip.start) split(tl, clip, at, tl.newId(), joined);
    insertAt(tl, store.clips(clip.trackId), { trackId: clip.trackId, from: null, at, by: dur });
    tl.write({
      ...settled(clip, at - clip.start),
      transition: undefined,
      ramp: undefined,
      fadeIn: 0,
      fadeOut: 0,
      ...{ id: claim(op.as), start: at, dur, in: sourceAt(clip, at), still: true },
    });
    return OK;
  }
  if (!store.asset(clip.asset)?.sound || clip.still) return fail(`${op.id} has no sound`);
  if (clip.ramp) return fail(`${op.id} is silent while its speed changes`);
  const { asset, start, dur, in: from, volume, speed, fadeIn, fadeOut } = clip;
  const track = usualTrack(tl, "audio", start, dur);
  tl.write({
    ...{ type: "audio", id: claim(op.as), asset, start, dur, in: from, speed, fadeIn, fadeOut },
    volume,
    trackId: track?.id ?? newTrack(tl, tl.newId(), "audio", tl.indexFor()!),
    ...(clip.keys?.volume && { keys: { volume: clip.keys.volume } }),
  });
  tl.patch(clip.id, { volume: 0, keys: without(clip, ["volume"]) });
  return OK;
}

function turn(tl: Timeline, clip: Footage, degrees: number): Step {
  const { project } = tl.store;
  const asset = tl.store.asset(clip.asset);
  const rotation = ((((clip.rotation + degrees + 180) % 360) + 360) % 360) - 180;
  const keys = clip.keys as Keys | undefined;
  // what showed whole or left no bars does so on its side as well
  const how =
    asset &&
    (["fit", "fill"] as const).find(
      (h) => Math.abs(scaleTo(h, clip, asset, project) - clip.scale) < 0.005,
    );
  tl.patch(clip.id, {
    rotation: rotation === -180 ? 180 : rotation,
    ...(how && { scale: scaleTo(how, { ...clip, rotation }, asset!, project) }),
    ...(keys?.rotation && {
      keys: { ...keys, rotation: keys.rotation.map((k) => ({ ...k, value: k.value + degrees })) },
    }),
  });
  return OK;
}

// the same moments run the other way. either file is the other one seen from its far end
function reverse(tl: Timeline, clip: Clip, id: string): Step {
  const { store } = tl;
  const [now, next] = ["asset" in clip ? store.asset(clip.asset) : undefined, store.asset(id)];
  const link =
    next?.backward && next.backward.of === now?.id
      ? next.backward
      : now?.backward?.of === id
        ? now.backward
        : null;
  if (!next || !link || !("in" in clip)) return fail(`${id} is not ${clip.id} back to front`);
  const { fps } = store.project;
  // what is last in one is first in the other
  const from = link.to * fps - sourceAt(clip, endOf(clip));
  const most = framesFrom(sourceFrames(next, fps), { in: from, speed: clip.speed });
  if (from < -1 || most < clip.dur - 1)
    return fail(`${id} does not reach as far as ${clip.id} does`);
  const ramp = "ramp" in clip && clip.ramp ? { ramp: rampBack(clip.ramp) } : {};
  tl.patch(clip.id, {
    asset: id,
    in: Math.max(0, from),
    dur: Math.min(clip.dur, most),
    ...ramp,
  });
  return OK;
}

function replace(tl: Timeline, clip: Clip, id: string): Step {
  const { store } = tl;
  const asset = store.asset(id);
  if (!asset) return fail(`media ${id} does not exist`);
  const fits = clip.type === "audio" ? asset.sound : isFootage(clip) && asset.kind !== "audio";
  if (!fits || !("asset" in clip)) return fail(`${asset.name} cannot take the place of ${clip.id}`);
  const type = clip.type === "audio" ? "audio" : asset.kind;
  const was = store.asset(clip.asset);
  if (asset.cleaned?.of === clip.asset || was?.cleaned?.of === id) {
    tl.patch(clip.id, { asset: id });
    return OK;
  }
  const source = sourceFrames(asset, store.project.fps);
  // in the place of a sample a short video is slowed down as far as it takes to last as long
  const sample = clip.type === "image" && clip.slot;
  const slow = Math.min(1, Math.max(0.25, source / clip.dur));
  const speed = sample ? slow : "speed" in clip ? clip.speed : 1;
  const most = framesFrom(source, { in: 0, speed });
  const dur = type === "image" ? clip.dur : Math.min(clip.dur, most);
  const place =
    isFootage(clip) && was?.w && asset.w ? placedLike(clip, was, asset, store.project) : null;
  const keys = without(clip, type === "image" ? ["volume"] : []) as Keys | null;
  if (keys?.scale && place && "scale" in clip) {
    const k = place.scale / clip.scale;
    keys.scale = keys.scale.map((x) => ({ ...x, value: x.value * k }));
  }
  const next = {
    ...clip,
    ...{ type, asset: id, dur, speed, in: 0, still: false, slot: null, keys, ...place },
    // its music is what is meant to be heard
    ...(sample && { volume: 0 }),
  };
  tl.write(Clip.parse(Object.fromEntries(Object.entries(next).filter(([, v]) => v !== null))));
  return OK;
}
