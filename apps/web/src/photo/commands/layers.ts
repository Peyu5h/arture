import {
  add,
  canMove,
  change,
  duplicate,
  type NewLayer,
  remove,
  reorder,
  setMask,
} from "@arture/photo";
import { toast } from "@arture/ui";
import {
  ArrowDown,
  ArrowUp,
  Blend,
  Brush,
  Contrast,
  Copy,
  CornerLeftDown,
  EyeOff,
  Grid2x2,
  ImageUp,
  Layers,
  Merge,
  PaintBucket,
  PencilLine,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  SquareDashed,
  Trash2,
} from "lucide-react";
import { swapPicture } from "../bring";
import { flatten, maskChosen, mergeAll, mergeDown } from "../paint/stamp";
import { canRetouch, retouch } from "../retouch";
import type { Session } from "../session";
import { commands, free, one, some } from "./command";

const masked = (s: Session) => one(s) && !!s.photo.mask(s.active!);
const unmasked = (s: Session) => one(s) && !masked(s);
const low = (s: Session) => one(s) && s.photo.layers[0]?.id !== s.active;

const put = (s: Session, layer: NewLayer) => s.pick(add(s.photo, layer, s.active ?? undefined));
const step = (s: Session, by: 1 | -1) => {
  const i = s.photo.layers.findIndex((l) => l.id === s.active);
  if (i >= 0) reorder(s.photo, s.active!, i + by);
};
const nudge = (s: Session, x: number, y: number) => {
  const l = s.layer;
  if (canMove(l)) change(s.photo, l.id, { x: l.x + x, y: l.y + y }, "nudge");
};
const addMask = (s: Session) => {
  if (s.chosen) return maskChosen(s, s.active!);
  setMask(s.photo, s.active!, { base: 1, pieces: new Map() });
  s.pick(s.active, "mask");
};
const turnOver = (s: Session, key: "maskFlip" | "maskOff") =>
  change(s.photo, s.active!, { [key]: !s.layer![key] || undefined });

const retouchable = (s: Session) => canRetouch(s.layer) && !s.busy;
const retouchNow = async (s: Session, edit: "cutout" | "enhance") => {
  const r = await retouch(s, s.active!, { edit });
  if (!r.ok) toast.error("That did not work", { description: r.error });
};

const swapNow = (s: Session) => {
  const id = s.active!;
  const input = Object.assign(document.createElement("input"), { type: "file", accept: "image/*" });
  input.onchange = () => {
    const file = input.files?.[0];
    if (file) void swapPicture(s, id, file);
  };
  input.click();
};

const ARROWS = [
  ["Left", -1, 0],
  ["Right", 1, 0],
  ["Up", 0, -1],
  ["Down", 0, 1],
] as const;

export const LAYERS = commands("Layers", [
  [
    "new-paint",
    "New paint layer",
    (s) => put(s, { type: "paint", name: "Paint" }),
    { keys: "Mod Shift N", icon: Brush, when: some },
  ],
  [
    "new-fill",
    "New colour or gradient layer",
    (s) => put(s, { type: "fill", name: "Fill", fill: s.colors[0] }),
    { icon: PaintBucket, when: some },
  ],
  [
    "new-adjust",
    "New adjustment layer",
    (s) => put(s, { type: "adjust", name: "Adjustment" }),
    { icon: SlidersHorizontal, when: some },
  ],
  [
    "rename",
    "Rename the layer",
    (s) => s.set("naming", s.active),
    { asks: true, keys: "F2", icon: PencilLine, when: one },
  ],
  [
    "swap-picture",
    "Swap the picture",
    swapNow,
    { asks: true, icon: ImageUp, when: (s) => s.layer?.type === "picture" },
  ],
  [
    "duplicate",
    "Duplicate the layer",
    (s) => s.pick(duplicate(s.photo, s.active!)),
    { keys: "Mod J", icon: Copy, when: one },
  ],
  [
    "remove",
    "Delete the layer",
    (s) => remove(s.photo, s.active!),
    { keys: "Del", icon: Trash2, danger: true, when: free },
  ],
  ["forward", "Move the layer up", (s) => step(s, 1), { keys: "Mod ]", icon: ArrowUp, when: one }],
  [
    "backward",
    "Move the layer down",
    (s) => step(s, -1),
    { keys: "Mod [", icon: ArrowDown, when: one },
  ],
  [
    "merge",
    "Merge with the layer below",
    (s) => s.work("Merging", () => mergeDown(s, s.active!)),
    { keys: "Mod E", icon: Merge, when: low },
  ],
  [
    "merge-all",
    "Merge all layers",
    (s) => s.work("Merging", () => mergeAll(s)),
    { icon: Layers, when: (s) => s.photo.layers.length > 1 },
  ],
  [
    "flatten",
    "Turn into pixels",
    (s) => s.work("Turning it into pixels", () => flatten(s, s.active!)),
    { icon: Grid2x2, when: one },
  ],
  [
    "cutout",
    "Remove the background",
    (s) => retouchNow(s, "cutout"),
    { icon: Scissors, when: retouchable },
  ],
  [
    "enhance",
    "Enhance the light and noise",
    (s) => retouchNow(s, "enhance"),
    { icon: Sparkles, when: retouchable },
  ],
  [
    "mask",
    "Add a mask",
    addMask,
    {
      icon: Blend,
      when: unmasked,
      name: (s) => (s.chosen ? "Show only this, with a mask" : "Add a mask"),
    },
  ],
  [
    "mask-flip",
    "Turn the mask round",
    (s) => turnOver(s, "maskFlip"),
    { icon: Contrast, when: masked },
  ],
  [
    "mask-off",
    "Use the mask or not",
    (s) => turnOver(s, "maskOff"),
    {
      icon: EyeOff,
      when: masked,
      name: (s) => (s.layer?.maskOff ? "Use the mask again" : "Leave the mask out"),
    },
  ],
  [
    "mask-remove",
    "Remove the mask",
    (s) => setMask(s.photo, s.active!, null),
    { icon: SquareDashed, when: masked },
  ],
  [
    "clip",
    "Clip to the layer below",
    (s) => change(s.photo, s.active!, { clip: !s.layer!.clip }),
    {
      keys: "Mod Alt G",
      icon: CornerLeftDown,
      when: (s) => low(s) || !!s.layer?.clip,
      name: (s) => (s.layer?.clip ? "Let go of the layer below" : "Clip to the layer below"),
    },
  ],
  ...ARROWS.map(
    ([key, x, y]) =>
      [
        `move-${key}`,
        `Move ${key.toLowerCase()} by a pixel`,
        (s: Session) => nudge(s, x, y),
        { keys: key, when: free },
      ] as const,
  ),
  ...ARROWS.map(
    ([key, x, y]) =>
      [
        `far-${key}`,
        `Move ${key.toLowerCase()} by ten`,
        (s: Session) => nudge(s, x * 10, y * 10),
        { keys: `Shift ${key}`, when: free },
      ] as const,
  ),
]);
