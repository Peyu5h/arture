import type { TimelineOpInput } from "../../model/ops";
import type { Asset, ClipOf, Key } from "../../model/schema";
import { sourceFrames } from "../../model/source";
import type { Timeline } from "../../model/timeline";
import { coverOf } from "./write";

type Slot = ClipOf<"image">;
// the sample pictures of a template that still wait for footage, in the order they are seen
export const slotsOf = (tl: Timeline): Slot[] =>
  [...tl.store.allClips()]
    .filter((c): c is Slot => c.type === "image" && !!c.slot)
    .sort((a, b) => a.start - b.start);

// puts footage where a sample picture is, as large, with its movement and its transition
export function fillSlots(
  tl: Timeline,
  pairs: readonly (readonly [Slot, Asset])[],
): TimelineOpInput[] {
  const { project } = tl.store;
  const filled = new Set(pairs.map(([c]) => c.id));
  const left = [...tl.store.allClips()].filter((c) => !filled.has(c.id));
  const used = new Set(left.flatMap((c) => ("asset" in c ? [c.asset] : [])));
  const ops = pairs.flatMap(([c, asset], i): TimelineOpInput[] => {
    const old = tl.store.asset(c.asset);
    const { id, type, trackId, start, dur, slot, asset: _, ...rest } = c;
    const whole = old ? coverOf(old, project) : 1;
    // what filled the frame still does; what stood in a place of its own fits into it
    const to =
      c.scale >= whole * 0.99 ? coverOf(asset, project) : fitInto(old ?? asset, asset, project);
    const k = to / (c.scale >= whole * 0.99 ? whole : 1);
    const larger = (l: Key[]) => l.map((x) => ({ ...x, value: x.value * k }));
    const keys = c.keys?.scale ? { ...c.keys, scale: larger(c.keys.scale) } : c.keys;
    const props = { ...rest, asset: asset.id, scale: c.scale * k, ...(keys && { keys }) };
    if (asset.kind === "image") return [{ op: "update", id, props: { ...props, slot: null } }];
    // a short video is slowed down as far as it takes to fill the time
    const speed = Math.min(1, Math.max(0.25, sourceFrames(asset, project.fps) / dur));
    return [
      { op: "delete", id },
      {
        op: "add",
        as: `tmp_fill${i}`,
        type: "video",
        trackId,
        start,
        dur,
        // the music is what is meant to be heard
        props: { ...props, speed, volume: 0 },
      },
    ];
  });
  const samples = new Set(pairs.map(([c]) => c.asset));
  const gone = [...samples].filter((id) => !used.has(id));
  return [...ops, ...gone.map((id) => ({ op: "delete_asset", id }) as const)];
}

type Size = Pick<Asset, "w" | "h">;
// how much larger or smaller a picture is shown than another, to stay within the same place
function fitInto(old: Size, now: Size, p: Size) {
  const shown = (a: Size) => {
    const k = Math.min(p.w / a.w, p.h / a.h);
    return [a.w * k, a.h * k] as const;
  };
  const [[ow, oh], [nw, nh]] = [shown(old), shown(now)];
  return Math.min(ow / nw, oh / nh);
}
