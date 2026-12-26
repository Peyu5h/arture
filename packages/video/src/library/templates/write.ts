import { applyOps } from "../../model/apply-ops";
import type { TimelineOpInput } from "../../model/ops";
import { isFree } from "../../model/place";
import type { Asset, Key } from "../../model/schema";
import { Timeline } from "../../model/timeline";
import { TITLES } from "../all";
import { clipOf, form, type Kit, kitOf, type Made } from "../kit";
import { SOUNDS, soundAsset } from "../sounds";
import { partsOf, writeGroups } from "../write";
import type { VideoTemplate } from "./list";
import { photoAsset } from "./photos";
import type { Say, Shot } from "./plan";
import { PLANS } from "./plans";

const FPS = 30;
const frames = (seconds: number) => Math.round(seconds * FPS);
// how much the picture grows over a shot, and how far it goes
const CLOSER = 1.09;
const ALONG = 0.022;
// goes on through a transition at either end
const PAST = 18;

// how large a picture is to fill the frame, when 1 fits all of it in
const coverOf = (a: Pick<Asset, "w" | "h">, p: { w: number; h: number }) => {
  const [x, y] = [p.w / a.w, p.h / a.h];
  return Math.max(x, y) / Math.min(x, y);
};

function shotProps(s: Shot, asset: Asset, kit: Kit, dur: number) {
  const at = { x: Math.round((s.place?.x ?? 0) * kit.w), y: Math.round((s.place?.y ?? 0) * kit.h) };
  const full = s.place?.scale ?? coverOf(asset, kit);
  const along = s.move === "left" || s.move === "right";
  const scale = along ? full * (1 + ALONG * 2) : full;
  const over = (from: number, to: number): Key[] => [
    { at: -PAST, value: from, ease: "linear" },
    { at: dur + PAST, value: to, ease: "linear" },
  ];
  const way = (s.move === "left" ? 1 : -1) * ALONG * kit.w;
  const keys = along
    ? { x: over(at.x + way, at.x - way) }
    : s.move === "in"
      ? { scale: over(scale, scale * CLOSER) }
      : s.move === "out"
        ? { scale: over(scale * CLOSER, scale) }
        : undefined;
  const [type, seconds, from] = s.cut ?? [];
  return {
    asset: asset.id,
    slot: s.slot,
    ...at,
    scale,
    ...(keys && { keys }),
    ...(type && { transition: { type, dur: frames(seconds!), ...(from && { from }) } }),
    ...(s.enter && { enter: { ...s.enter, dur: frames(s.enter.seconds) } }),
    ...(s.fadeOut && { fadeOut: frames(s.fadeOut) }),
  };
}

function madeOf(say: Say, kit: Kit, project: { w: number; h: number; fps: number }): Made[] {
  const dur = frames(say.at + say.seconds) - frames(say.at);
  const title = "title" in say && TITLES.find((t) => t.id === say.title);
  const parts = title
    ? partsOf(title, project, { dur, words: "words" in say ? say.words : undefined, at: say.to })
    : "parts" in say
      ? say.parts.map((p) => clipOf(p, kit, dur, FPS))
      : [];
  return parts.map((m) => ({ ...m, start: m.start + frames(say.at) }));
}

// a finished video in one step: an empty project takes its shape, others get it at their end
export function writeTemplate(tl: Timeline, t: VideoTemplate): TimelineOpInput[] {
  const { store } = tl;
  const start = store.end;
  const project = start ? store.project : { ...store.project, w: t.w, h: t.h, fps: FPS };
  const kit = kitOf(project);
  const plan = PLANS[t.slug]!(kit);
  const ops: TimelineOpInput[] = [];
  if (!start) {
    const { w, h, fps } = project;
    ops.push({ op: "project", props: { w, h, fps, background: plan.background ?? "#000000" } });
  }
  const known = new Set(store.assets().map((a) => a.id));
  const need = (asset: Asset) => {
    if (!known.has(asset.id)) ops.push({ op: "add_asset", asset });
    known.add(asset.id);
    return asset;
  };

  const main = store.tracks("visual")[0]!.id;
  let seconds = 0;
  let at = start;
  for (const [i, s] of plan.shots.entries()) {
    const asset = need(photoAsset(s.photo));
    seconds += s.seconds;
    const dur = start + frames(seconds) - at;
    const props = shotProps(s, asset, kit, dur);
    const as = `tmp_shot${i}`;
    ops.push({ op: "add", as, type: "image", trackId: main, start: at, dur, props });
    at += dur;
  }
  const length = at - start;
  const dim = form(kit.w, kit.h, { name: "Shade", color: "#000000", opacity: plan.dim ?? 0 });
  const says = plan.says.map((s) => madeOf(s, kit, project));
  ops.push(...writeGroups(tl, plan.dim ? [[clipOf(dim, kit, length, FPS)], ...says] : says, start));

  const rows = store.tracks("audio").filter((r) => isFree(store.clips(r.id), start, length));
  type Heard = readonly [id: string, from: number, volume: number, fadeOut: number];
  const hear = (list: readonly Heard[], name: string) => {
    let trackId = rows.shift()?.id;
    if (!trackId) {
      trackId = `tmp_${name}`;
      ops.push({ op: "add_track", as: trackId, kind: "audio" });
    }
    for (const [i, [id, from, volume, fadeOut]] of list.entries()) {
      const sound = SOUNDS.find((s) => s.id === id)!;
      const props = { asset: need(soundAsset(sound)).id, volume, fadeOut };
      const dur = Math.min(frames(sound.seconds), length - from);
      const put = { type: "audio", trackId, start: start + from, dur, props } as const;
      ops.push({ op: "add", as: `tmp_${name}${i}`, ...put });
    }
  };
  hear([[plan.music[0], 0, plan.music[1], frames(1.5)]], "music");
  // an effect that begins before another has faded goes in a row of its own
  const apart: Heard[][] = [];
  for (const [id, at, volume] of plan.effects ?? []) {
    const free = apart.find((row) => {
      const [last, from] = row.at(-1)!;
      return from + frames(SOUNDS.find((s) => s.id === last)!.seconds) <= frames(at);
    });
    const one: Heard = [id, frames(at), volume, 0];
    if (free) free.push(one);
    else apart.push([one]);
  }
  for (const [i, row] of apart.entries()) hear(row, `effect${i}_`);
  return ops;
}

// a template on its own, for showing it where there is no project
export function templateCut(t: VideoTemplate) {
  const tl = new Timeline();
  tl.seed(t.w, t.h);
  applyOps(tl, { label: t.title, ops: writeTemplate(tl, t) });
  return tl.store.cut();
}
