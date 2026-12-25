import {
  type Asset,
  type CaptionClip,
  type Clip,
  captionsOf,
  endOf,
  isFootage,
  isVisual,
  nextFree,
  type TimelineOpInput,
} from "@arture/video";
import { chosen } from "./actions";
import { reveal } from "./add-media";
import type { Ctx } from "./commands";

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
  const groups = new Map<string, string[]>();
  copied.clips.forEach((c, i) => {
    if (c.type === "caption") return;
    const { id: _, type, trackId, start, dur, ...rest } = c;
    // a transition comes along only with the clip it starts from
    const { transition, group, ...plain } =
      "transition" in rest ? rest : { ...rest, transition: undefined };
    const both = copied!.clips.some((o) => o.trackId === trackId && endOf(o) === start);
    const props = both && transition ? { ...plain, transition } : plain;
    if (group) groups.set(group, [...(groups.get(group) ?? []), `tmp_${i}`]);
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
  for (const ids of groups.values()) ops.push({ op: "group", ids });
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

export const canPaste = () => !!copied;

export function duplicate(c: Ctx) {
  const clips = chosen(c);
  const as = (x: Clip) => `tmp_${clips.indexOf(x)}`;
  const groups = new Map<string, Clip[]>();
  for (const x of clips) if (x.group) groups.set(x.group, [...(groups.get(x.group) ?? []), x]);
  const r = c.session.apply("Duplicate", [
    ...clips.map((x) => ({ op: "duplicate" as const, id: x.id, as: as(x) })),
    // the copies belong together as the ones they came from do
    ...[...groups.values()].map((g) => ({ op: "group" as const, ids: g.map(as) })),
  ]);
  reveal(c.session, Object.values(r.ids));
}

// what a clip looks and sounds like, without what it is and when it plays
const PLACE = ["x", "y", "scale", "rotation", "opacity", "blend"];
const FOOTAGE = ["crop", "flipX", "flipY", "look", "chroma", "radius", "border", "shadow"];
const TEXT = ["font", "weight", "size", "color", "align", "w", "background", "enter", "exit"];
export function pasteSettings(c: Ctx) {
  const from = copied?.clips[0] as (Clip & Record<string, unknown>) | undefined;
  if (!from) return;
  const ops = chosen(c).flatMap((to): TimelineOpInput[] => {
    const both = (is: (x: Clip) => boolean) => is(from) && is(to);
    const names = [
      ...(both(isVisual) ? PLACE : []),
      ...(both(isFootage) ? FOOTAGE : []),
      ...(both((x) => x.type === "text") ? TEXT : []),
      ...(both((x) => "volume" in x) ? ["volume"] : []),
    ];
    if (!names.length) return [];
    const props = Object.fromEntries(names.map((n) => [n, from[n] ?? null]));
    return [{ op: "update", id: to.id, props }];
  });
  c.session.apply("Paste settings", ops);
}
