import type { TimelineOpInput as Op, Timeline } from "@arture/video";
import { endOf, isFootage, maskOf, shownSize } from "@arture/video";
import {
  curveOf,
  fillSlots,
  isMusic,
  RAMPS,
  SOUNDS,
  slotsOf,
  soundAsset,
  TEMPLATES,
  TITLES,
  textsOf,
  writeSound,
  writeTemplate,
  writeTitle,
} from "@arture/video/library";
import type { z } from "zod";
import type { DressOp, SoundOp, TemplateOp, TitleOp } from "./schema";

// ready titles, sounds and whole videos as ordinary ops, or what is wrong with asking for one
export function writeTitled(tl: Timeline, op: z.infer<typeof TitleOp>): Op[] | string {
  const title = TITLES.find((t) => t.id === op.style)!;
  const sample = textsOf(title);
  const { texts } = op;
  // a countdown says its numbers by itself
  if (texts.length !== sample.length && !(title.id === "countdown" && !texts.length))
    return `${op.style} takes ${sample.length} texts, such as ${JSON.stringify(sample)}, and got ${texts.length}`;
  const { fps } = tl.store.project;
  const f = (s: number) => Math.round(s * fps);
  const at = op.x === undefined && op.y === undefined ? undefined : { x: op.x ?? 0, y: op.y ?? 0 };
  const ops = writeTitle(tl, title, {
    start: f(op.start),
    dur: op.dur === undefined ? undefined : f(op.dur),
    words: texts.map((w) => w.replaceAll("*", "")),
    at,
  });
  const on = /\*([^*]+)\*/.exec(texts.join(" "))?.[1];
  return ops.map((o) => {
    const mark = o.op === "add" && (o.props as { mark?: object } | undefined)?.mark;
    return mark && on ? { ...o, props: { ...o.props, mark: { ...mark, on } } } : o;
  });
}

// music fills the time to the end of the picture and fades out with it
export function writeHeard(tl: Timeline, op: z.infer<typeof SoundOp>): Op[] {
  const sound = SOUNDS.find((s) => s.id === op.name)!;
  const start = Math.round(op.start * tl.store.project.fps);
  const seen = tl.store.tracks("visual").flatMap((t) => tl.store.clips(t.id).at(-1) ?? []);
  const until = Math.max(0, ...seen.map(endOf));
  const ops = writeSound(tl, soundAsset(sound), { start, ...(isMusic(sound) && { until }) });
  return ops.map((o) => (o.op === "add" ? { ...o, props: { ...o.props, volume: op.volume } } : o));
}

export function writeReady(
  tl: Timeline,
  op: z.infer<typeof TemplateOp>,
  apply: (ops: Op[]) => string | null,
): Op[] | string {
  const files = op.files.map(
    (f) => tl.store.asset(f) ?? tl.store.assets().find((a) => a.name === f),
  );
  const lost = op.files.filter((_, i) => !files[i]);
  if (lost[0]) return `no file "${lost[0]}"`;
  if (files.some((a) => a?.kind === "audio")) return "files are the videos and pictures to show";
  const had = new Set(slotsOf(tl).map((c) => c.id));
  const failed = apply(writeTemplate(tl, TEMPLATES.find((t) => t.slug === op.name)!));
  if (failed) return failed;
  const places = slotsOf(tl).filter((c) => !had.has(c.id));
  if (files.length > places.length) return `${op.name} has places for ${places.length} files`;
  return fillSlots(
    tl,
    places.flatMap((c, i) => (files[i] ? [[c, files[i]] as const] : [])),
  );
}

// effects, a mask and a changing speed on some shots, or on all of them
export function writeDressed(tl: Timeline, op: z.infer<typeof DressOp>): Op[] | string {
  const { store } = tl;
  const { ids, amount, mask, curve } = op;
  const clips = ids?.map((id) => store.clip(id)) ?? [...store.allClips()].filter(isFootage);
  const effects = op.effects?.map((type) => ({ type, amount }));
  const points = RAMPS.find((r) => curveOf(r) === curve)?.points ?? null;
  const ops: Op[] = [];
  for (const [i, c] of clips.entries()) {
    if (!c || !isFootage(c)) return `${ids?.[i]} is not a video or an image`;
    const { project } = store;
    const size = shownSize(store.asset(c.asset) ?? project, project, c.crop);
    const props = {
      ...(effects && { effects: effects.length ? effects : null }),
      ...(mask && { mask: mask === "none" ? null : maskOf(mask, size) }),
    };
    if (Object.keys(props).length) ops.push({ op: "update", id: c.id, props });
    const moves = c.type === "video" && !c.still;
    if (curve && moves) ops.push({ op: "ramp", id: c.id, points, ripple: true });
    else if (curve && ids) return `${c.id} is a still picture, which has no speed`;
  }
  return ops;
}
