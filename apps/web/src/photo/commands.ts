import {
  add,
  blank,
  canMove,
  change,
  duplicate,
  inverted,
  mirror,
  type NewLayer,
  remove,
  reorder,
  setMask,
  turn,
} from "@arture/photo";
import { copy } from "./choose/clip";
import { closeCorners, rasterSize } from "./choose/shapes";
import { clear, fill } from "./paint/pour";
import { chooseLayer, flatten, lift, maskChosen, mergeAll, mergeDown } from "./paint/stamp";
import type { Session } from "./session";
import { TOOLS, type ToolId } from "./tools";

export type Command = {
  id: string;
  label: string;
  group: "Tools" | "Edit" | "Selection" | "Layers" | "Picture" | "View";
  keys?: string;
  when?: (s: Session) => boolean;
  run: (s: Session) => void;
};

const some = (s: Session) => !s.photo.empty;
const one = (s: Session) => !!s.layer;
const chosen = (s: Session) => !!s.chosen;
const masked = (s: Session) => one(s) && !!s.photo.mask(s.active!);
const all = (s: Session) => {
  const { w, h } = rasterSize(s.photo.size);
  return blank(w, h, 255);
};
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
  {
    ...{ id: "corners-done", label: "Close the outline", keys: "Enter", group: "Selection" },
    ...{ when: (s) => !!s.sketch, run: closeCorners },
  },
  {
    ...{ id: "corners-leave", label: "Leave the outline", keys: "Escape", group: "Selection" },
    ...{ when: (s) => !!s.sketch, run: (s) => s.draw(null) },
  },
  {
    ...{ id: "all", label: "Select everything", keys: "Mod A", group: "Selection", when: some },
    run: (s) => s.choose(all(s)),
  },
  {
    ...{ id: "none", label: "Select nothing", keys: "Mod D", group: "Selection" },
    ...{ when: chosen, run: (s) => s.choose(null) },
  },
  {
    ...{ id: "again", label: "Select it again", keys: "Mod Shift D", group: "Selection" },
    ...{ when: some, run: (s) => s.chooseAgain() },
  },
  {
    ...{ id: "others", label: "Select the rest", keys: "Mod Shift I", group: "Selection" },
    ...{ when: chosen, run: (s) => s.choose(inverted(s.chosen!)) },
  },
  {
    ...{ id: "choose-layer", label: "Select what the layer shows", group: "Selection" },
    ...{ when: one, run: (s) => void chooseLayer(s, s.active!) },
  },
  {
    ...{ id: "copy", label: "Copy what is seen", keys: "Mod C", group: "Edit" },
    ...{ when: some, run: (s) => void copy(s) },
  },
  {
    ...{ id: "lift", label: "Copy it to a new layer", keys: "Mod J", group: "Selection" },
    ...{ when: (s) => chosen(s) && one(s), run: (s) => void lift(s, s.active!, false) },
  },
  {
    ...{ id: "cut", label: "Cut it to a new layer", keys: "Mod Shift J", group: "Selection" },
    ...{ when: (s) => chosen(s) && one(s), run: (s) => void lift(s, s.active!, true) },
  },
  {
    ...{ id: "clear", label: "Clear it", keys: "Del", group: "Selection" },
    ...{ when: chosen, run: clear },
  },
  {
    ...{ id: "fill", label: "Fill with the colour", keys: "Alt Del", group: "Edit" },
    ...{ when: some, run: (s) => fill(s, null) },
  },
  { id: "undo", label: "Undo", keys: "Mod Z", group: "Edit", run: (s) => s.undo() },
  { id: "redo", label: "Redo", keys: "Mod Shift Z", group: "Edit", run: (s) => s.redo() },
  {
    ...{ id: "smaller", label: "Smaller brush", keys: "[", group: "Edit" },
    run: (s) => s.setBrush({ size: Math.max(1, Math.round(s.brush.size / 1.2)) }),
  },
  {
    ...{ id: "larger", label: "Larger brush", keys: "]", group: "Edit" },
    run: (s) => s.setBrush({ size: Math.min(1000, Math.ceil(s.brush.size * 1.2)) }),
  },
  {
    ...{ id: "swap", label: "Swap the colours", keys: "X", group: "Edit" },
    run: (s) => s.setColors([s.colors[1], s.colors[0]]),
  },
  {
    ...{ id: "plain", label: "Black and white colours", keys: "D", group: "Edit" },
    run: (s) => s.setColors(["#000000", "#ffffff"]),
  },
  {
    ...{ id: "new-paint", label: "New paint layer", keys: "Mod Shift N", group: "Layers" },
    ...{ when: some, run: (s) => addLayer(s, { type: "paint", name: "Paint" }) },
  },
  {
    ...{ id: "new-fill", label: "New colour or gradient layer", group: "Layers" },
    ...{ when: some, run: (s) => addLayer(s, { type: "fill", name: "Fill", fill: s.colors[0] }) },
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
    ...{ id: "merge", label: "Merge with the layer below", keys: "Mod E", group: "Layers" },
    when: (s) => one(s) && s.photo.layers[0]?.id !== s.active,
    run: (s) => void mergeDown(s, s.active!),
  },
  {
    ...{ id: "merge-all", label: "Merge all layers", group: "Layers" },
    ...{ when: (s) => s.photo.layers.length > 1, run: (s) => void mergeAll(s) },
  },
  {
    ...{ id: "flatten", label: "Turn into pixels", group: "Layers" },
    ...{ when: one, run: (s) => void flatten(s, s.active!) },
  },
  {
    ...{ id: "mask-flip", label: "Turn the mask round", group: "Layers", when: masked },
    run: (s) => change(s.photo, s.active!, { maskFlip: !s.layer!.maskFlip || undefined }),
  },
  {
    ...{ id: "mask-off", label: "Use the mask or not", group: "Layers", when: masked },
    run: (s) => change(s.photo, s.active!, { maskOff: !s.layer!.maskOff || undefined }),
  },
  {
    ...{ id: "mask-remove", label: "Remove the mask", group: "Layers", when: masked },
    run: (s) => setMask(s.photo, s.active!, null),
  },
  {
    ...{ id: "clip", label: "Clip to the layer below", keys: "Mod Alt G", group: "Layers" },
    ...{ when: one, run: (s) => change(s.photo, s.active!, { clip: !s.layer!.clip }) },
  },
  {
    ...{ id: "mask", label: "Add a mask", group: "Layers" },
    when: (s) => one(s) && !s.photo.mask(s.active!),
    run: (s) => {
      if (s.chosen) return maskChosen(s, s.active!);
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
