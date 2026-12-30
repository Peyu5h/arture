import type { Clip, TrackKind } from "@arture/video";
import type { Drop } from "../add-media";

export interface Carried {
  kind: Exclude<TrackKind, "caption">;
  dur: number;
  drop: (to: Drop) => void;
  // belongs on a cut and not in a free place
  onCut?: (clip: Clip) => void;
  // or on a clip itself, where it is one that can take it
  onClip?: (clip: Clip) => void;
  fits?: (clip: Clip) => boolean;
}
// what is being dragged out of a panel; browsers hide a drag's data until it is dropped
export const carry: { now: Carried | null } = { now: null };
export const DRAG = "application/x-arture-media";

export const draggable = (thing: () => Carried) => ({
  draggable: true,
  onDragStart: (e: React.DragEvent) => {
    carry.now = thing();
    e.dataTransfer.setData(DRAG, "");
    e.dataTransfer.effectAllowed = "copy";
  },
  onDragEnd: () => {
    carry.now = null;
  },
});
