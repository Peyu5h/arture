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
  textLook,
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
  const r = c.session.apply(
    "Duplicate",
    chosen(c).map((x, i) => ({ op: "duplicate", id: x.id, as: `tmp_${i}` })),
  );
  reveal(c.session, Object.values(r.ids));
}

// what a clip looks and sounds like, without what it is and when it plays
const PLACE = ["x", "y", "scale", "rotation", "opacity", "blend"];
const FOOTAGE = [
  "crop",
  "flipX",
  "flipY",
  "look",
  "chroma",
  "effects",
  "mask",
  "radius",
  "border",
  "shadow",
];
const MOVES = ["enter", "exit", "loop"];
const TEXT = [
  "font",
  "weight",
  "size",
  "color",
  "align",
  "w",
  "background",
  ...Object.keys(textLook),
];
const SHAPE = ["color", "stroke", "radius"];
export function pasteSettings(c: Ctx) {
  const from = copied?.clips[0] as (Clip & Record<string, unknown>) | undefined;
  if (!from) return;
  const ops = chosen(c).flatMap((to): TimelineOpInput[] => {
    const both = (is: (x: Clip) => boolean) => is(from) && is(to);
    const names = [
      ...(both(isVisual) ? [...PLACE, ...MOVES] : []),
      ...(both(isFootage) ? FOOTAGE : []),
      ...(both((x) => x.type === "text") ? TEXT : []),
      ...(both((x) => x.type === "shape") ? SHAPE : []),
      ...(both((x) => "volume" in x) ? ["volume"] : []),
    ];
    if (!names.length) return [];
    const props = Object.fromEntries(names.map((n) => [n, from[n] ?? null]));
    return [{ op: "update", id: to.id, props }];
  });
  c.session.apply("Paste settings", ops);
}
