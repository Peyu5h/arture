import {
  add,
  canMove,
  change,
  duplicate,
  mirror,
  type NewLayer,
  remove,
  reorder,
  setMask,
  turn,
} from "@arture/photo";
import type { Session } from "./session";
import { TOOLS, type ToolId } from "./tools";

export type Command = {
  id: string;
  label: string;
  group: "Tools" | "Edit" | "Layers" | "Picture" | "View";
  keys?: string;
  when?: (s: Session) => boolean;
  run: (s: Session) => void;
};

const some = (s: Session) => !s.photo.empty;
const one = (s: Session) => !!s.layer;
const free = (s: Session) => !!s.layer && !s.layer.locked;

export function addLayer(s: Session, layer: NewLayer) {
  s.pick(add(s.photo, layer, s.active ?? undefined));
}
const step = (s: Session, by: 1 | -1) => {
  const i = s.photo.layers.findIndex((l) => l.id === s.active);
  if (i >= 0) reorder(s.photo, s.active!, i + by);
};
const nudge = (s: Session, x: number, y: number) => {
  const l = s.layer;
  if (canMove(l)) change(s.photo, l.id, { x: l.x + x, y: l.y + y }, "nudge");
};

const tool = ({ id, label, key }: (typeof TOOLS)[number]): Command => ({
  ...{ id: `tool-${id}`, label, keys: key, group: "Tools" },
  run: (s) => s.use(id as ToolId),
});
export const COMMANDS: Command[] = [
  ...TOOLS.map(tool),
  {
    ...{ id: "crop-done", label: "Crop", keys: "Enter", group: "Edit" },
    ...{ when: (s) => !!s.cut, run: (s) => s.endCrop(true) },
  },
  {
    ...{ id: "crop-leave", label: "Leave the crop", keys: "Escape", group: "Edit" },
    ...{ when: (s) => !!s.cut, run: (s) => s.endCrop(false) },
  },
  { id: "undo", label: "Undo", keys: "Mod Z", group: "Edit", run: (s) => s.undo() },
  { id: "redo", label: "Redo", keys: "Mod Shift Z", group: "Edit", run: (s) => s.redo() },
  {
    ...{ id: "smaller", label: "Smaller brush", keys: "[", group: "Edit" },
    run: (s) => s.set("brush", { ...s.brush, size: Math.max(1, Math.round(s.brush.size / 1.2)) }),
  },
  {
    ...{ id: "larger", label: "Larger brush", keys: "]", group: "Edit" },
    run: (s) => s.set("brush", { ...s.brush, size: Math.min(1000, Math.ceil(s.brush.size * 1.2)) }),
  },
  {
    ...{ id: "swap", label: "Swap the colours", keys: "X", group: "Edit" },
    run: (s) => s.set("colors", [s.colors[1], s.colors[0]]),
  },
  {
    ...{ id: "plain", label: "Black and white colours", keys: "D", group: "Edit" },
    run: (s) => s.set("colors", ["#000000", "#ffffff"]),
  },
  {
    ...{ id: "new-paint", label: "New paint layer", keys: "Mod Shift N", group: "Layers" },
    ...{ when: some, run: (s) => addLayer(s, { type: "paint", name: "Paint" }) },
  },
  {
    ...{ id: "new-adjust", label: "New adjustment layer", group: "Layers" },
    ...{ when: some, run: (s) => addLayer(s, { type: "adjust", name: "Adjustment" }) },
  },
  {
    ...{ id: "duplicate", label: "Duplicate the layer", keys: "Mod J", group: "Layers" },
    when: one,
    run: (s) => s.pick(duplicate(s.photo, s.active!)),
  },
  {
    ...{ id: "remove", label: "Delete the layer", keys: "Del", group: "Layers" },
    ...{ when: free, run: (s) => remove(s.photo, s.active!) },
  },
  {
    ...{ id: "forward", label: "Move the layer up", keys: "Mod ]", group: "Layers" },
    ...{ when: one, run: (s) => step(s, 1) },
  },
  {
    ...{ id: "backward", label: "Move the layer down", keys: "Mod [", group: "Layers" },
    ...{ when: one, run: (s) => step(s, -1) },
  },
  {
    ...{ id: "clip", label: "Clip to the layer below", keys: "Mod Alt G", group: "Layers" },
    ...{ when: one, run: (s) => change(s.photo, s.active!, { clip: !s.layer!.clip }) },
  },
  {
    ...{ id: "mask", label: "Add a mask", group: "Layers" },
    when: (s) => one(s) && !s.photo.mask(s.active!),
    run: (s) => {
      setMask(s.photo, s.active!, { base: 1, pieces: new Map() });
      s.pick(s.active, "mask");
    },
  },
  ...(
    [
      ["Left", -1, 0],
      ["Right", 1, 0],
      ["Up", 0, -1],
      ["Down", 0, 1],
    ] as const
  ).flatMap(([key, x, y]): Command[] => [
    {
      ...{ id: `move-${key}`, label: `Move ${key.toLowerCase()} by a pixel`, keys: key },
      ...{ group: "Layers", when: free, run: (s) => nudge(s, x, y) },
    },
    {
      ...{ id: `far-${key}`, label: `Move ${key.toLowerCase()} by ten`, keys: `Shift ${key}` },
      ...{ group: "Layers", when: free, run: (s) => nudge(s, x * 10, y * 10) },
    },
  ]),
  {
    ...{ id: "turn-right", label: "Turn right", group: "Picture", when: some },
    run: (s) => turn(s.photo, 1),
  },
  {
    ...{ id: "turn-left", label: "Turn left", group: "Picture", when: some },
    run: (s) => turn(s.photo, -1),
  },
  {
    ...{ id: "mirror-x", label: "Mirror left to right", group: "Picture", when: some },
    run: (s) => mirror(s.photo, "x"),
  },
  {
    ...{ id: "mirror-y", label: "Mirror top to bottom", group: "Picture", when: some },
    run: (s) => mirror(s.photo, "y"),
  },
  {
    ...{ id: "zoom-in", label: "Zoom in", keys: "Mod =", group: "View" },
    run: (s) => s.camera.zoomTo(s.camera.zoom * 1.4),
  },
  {
    ...{ id: "zoom-out", label: "Zoom out", keys: "Mod -", group: "View" },
    run: (s) => s.camera.zoomTo(s.camera.zoom / 1.4),
  },
  {
    ...{ id: "fit", label: "Fit in the window", keys: "Mod 0", group: "View" },
    run: (s) => s.camera.fit(s.photo.size),
  },
  {
    ...{ id: "before", label: "Show it without the edits", keys: "\\\\", group: "View" },
    ...{ when: some, run: (s) => s.compare(!s.before) },
  },
  {
    ...{ id: "full", label: "Actual size", keys: "Mod 1", group: "View" },
    run: (s) => s.camera.zoomTo(1),
  },
];
export const command = (id: string) => COMMANDS.find((c) => c.id === id)!;
export const can = (s: Session, c: Command) => c.when?.(s) ?? true;
