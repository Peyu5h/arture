import { mirror, turn } from "@arture/photo";
import {
  FlipHorizontal2,
  FlipVertical2,
  Frame,
  Maximize,
  RotateCcwSquare,
  RotateCwSquare,
  Scaling,
  SquareSplitHorizontal,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { commands, some } from "./command";

export const PICTURE = commands("Picture", [
  [
    "picture-size",
    "Change the picture size",
    (s) => s.set("window", "picture"),
    { asks: true, icon: Scaling, keys: "Mod Alt I", when: some },
  ],
  [
    "canvas-size",
    "Add or take away room",
    (s) => s.set("window", "canvas"),
    { asks: true, icon: Frame, keys: "Mod Alt C", when: some },
  ],
  ["turn-right", "Turn right", (s) => turn(s.photo, 1), { icon: RotateCwSquare, when: some }],
  ["turn-left", "Turn left", (s) => turn(s.photo, -1), { icon: RotateCcwSquare, when: some }],
  [
    "mirror-x",
    "Mirror left to right",
    (s) => mirror(s.photo, "x"),
    { icon: FlipHorizontal2, when: some },
  ],
  [
    "mirror-y",
    "Mirror top to bottom",
    (s) => mirror(s.photo, "y"),
    { icon: FlipVertical2, when: some },
  ],
]);
export const VIEW = commands("View", [
  [
    "zoom-in",
    "Zoom in",
    (s) => s.camera.zoomTo(s.camera.zoom * 1.4),
    { icon: ZoomIn, keys: "Mod =" },
  ],
  [
    "zoom-out",
    "Zoom out",
    (s) => s.camera.zoomTo(s.camera.zoom / 1.4),
    { icon: ZoomOut, keys: "Mod -" },
  ],
  [
    "fit",
    "Fit in the window",
    (s) => s.camera.fit(s.photo.size),
    { icon: Maximize, keys: "Mod 0" },
  ],
  ["full", "Actual size", (s) => s.camera.zoomTo(1), { keys: "Mod 1" }],
  [
    "before",
    "Show it without the edits",
    (s) => s.compare(!s.before),
    {
      icon: SquareSplitHorizontal,
      keys: "\\",
      when: some,
      name: (s) => (s.before ? "Show the edits" : "Show it without the edits"),
    },
  ],
]);
