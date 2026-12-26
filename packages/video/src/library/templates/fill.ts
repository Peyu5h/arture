import type { TimelineOpInput } from "../../model/ops";
import type { Asset, ClipOf } from "../../model/schema";
import type { Timeline } from "../../model/timeline";

type Slot = ClipOf<"image">;
// the sample pictures of a template that still wait for footage, in the order they are seen
export const slotsOf = (tl: Timeline): Slot[] =>
  [...tl.store.allClips()]
    .filter((c): c is Slot => c.type === "image" && !!c.slot)
    .sort((a, b) => a.start - b.start);

// puts footage where the sample pictures are, and lets go of the samples nothing shows any more
export function fillSlots(
  tl: Timeline,
  pairs: readonly (readonly [Slot, Asset])[],
): TimelineOpInput[] {
  const filled = new Set(pairs.map(([c]) => c.id));
  const left = [...tl.store.allClips()].filter((c) => !filled.has(c.id));
  const used = new Set(left.flatMap((c) => ("asset" in c ? [c.asset] : [])));
  const gone = new Set(pairs.flatMap(([c]) => (used.has(c.asset) ? [] : [c.asset])));
  return [
    ...pairs.map(([c, asset]) => ({ op: "replace", id: c.id, asset: asset.id }) as const),
    ...[...gone].map((id) => ({ op: "delete_asset", id }) as const),
  ];
}
