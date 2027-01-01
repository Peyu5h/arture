import { ArrowLeftRight, Copy, PaintBucket, Redo2, Undo2 } from "lucide-react";
import { copy } from "../choose/clip";
import { fill } from "../paint/pour";
import type { Session } from "../session";
import { commands, some } from "./command";

const cropping = (s: Session) => !!s.cut;
const larger = (s: Session, by: number) =>
  s.setBrush({ size: Math.min(1000, Math.max(1, Math.round(s.brush.size * by))) });

export const EDIT = commands("Edit", [
  ["crop-done", "Crop", (s) => s.endCrop(true), { keys: "Enter", when: cropping }],
  ["crop-leave", "Leave the crop", (s) => s.endCrop(false), { keys: "Escape", when: cropping }],
  ["undo", "Undo", (s) => s.undo(), { icon: Undo2, keys: "Mod Z", when: (s) => s.canUndo() }],
  ["redo", "Redo", (s) => s.redo(), { icon: Redo2, keys: "Mod Shift Z", when: (s) => s.canRedo() }],
  ["search", "Find an action", (s) => s.set("window", "search"), { asks: true, keys: "Mod K" }],
  [
    "copy",
    "Copy what is seen",
    (s) => s.work("Copying", () => copy(s)),
    { icon: Copy, keys: "Mod C", when: some },
  ],
  [
    "fill",
    "Fill with the colour",
    (s) => fill(s, null),
    { icon: PaintBucket, keys: "Alt Del", when: some },
  ],
  ["smaller", "Smaller brush", (s) => larger(s, 1 / 1.2), { keys: "[" }],
  ["larger", "Larger brush", (s) => larger(s, 1.2), { keys: "]" }],
  [
    "swap",
    "Swap the colours",
    (s) => s.setColors([s.colors[1], s.colors[0]]),
    { icon: ArrowLeftRight, keys: "X" },
  ],
  ["plain", "Black and white colours", (s) => s.setColors(["#000000", "#ffffff"]), { keys: "D" }],
]);
