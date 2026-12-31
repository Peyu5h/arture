import { blank, inverted } from "@arture/photo";
import { toast } from "@arture/ui";
import {
  BoxSelect,
  CopyPlus,
  Eraser,
  History,
  Scissors,
  SquareDashedMousePointer,
  SquareStack,
  SquareX,
  UserRound,
} from "lucide-react";
import { closeCorners, rasterSize } from "../choose/shapes";
import { clear } from "../paint/pour";
import { chooseLayer, lift } from "../paint/stamp";
import { canRetouch, subject } from "../retouch";
import type { Session } from "../session";
import { chosen, commands, one, some } from "./command";

const everything = (s: Session) => {
  const { w, h } = rasterSize(s.photo.size);
  return blank(w, h, 255);
};
const chooseSubject = async (s: Session) => {
  const r = await subject(s, s.active!);
  if (r.ok) s.choose(r.raster);
  else toast.error("That did not work", { description: r.error });
};
const drawing = (s: Session) => !!s.sketch;
const onLayer = (s: Session) => chosen(s) && one(s);

export const SELECTION = commands("Selection", [
  ["corners-done", "Close the outline", closeCorners, { keys: "Enter", when: drawing }],
  ["corners-leave", "Leave the outline", (s) => s.draw(null), { keys: "Escape", when: drawing }],
  [
    "all",
    "Select everything",
    (s) => s.choose(everything(s)),
    { icon: BoxSelect, keys: "Mod A", when: some },
  ],
  [
    "subject",
    "Select the subject",
    (s) => void chooseSubject(s),
    { icon: UserRound, when: (s) => canRetouch(s.layer) && !s.busy },
  ],
  ["none", "Select nothing", (s) => s.choose(null), { icon: SquareX, keys: "Mod D", when: chosen }],
  [
    "again",
    "Select it again",
    (s) => s.choice.again(),
    { icon: History, keys: "Mod Shift D", when: (s) => s.choice.before },
  ],
  [
    "others",
    "Select the rest",
    (s) => s.choose(inverted(s.chosen!)),
    { icon: SquareStack, keys: "Mod Shift I", when: chosen },
  ],
  [
    "choose-layer",
    "Select what the layer shows",
    (s) => void s.work("Looking at the layer", () => chooseLayer(s, s.active!)),
    { icon: SquareDashedMousePointer, when: one },
  ],
  [
    "lift",
    "Copy it to a new layer",
    (s) => void s.work("Copying", () => lift(s, s.active!, false)),
    { icon: CopyPlus, keys: "Mod J", when: onLayer },
  ],
  [
    "cut",
    "Cut it to a new layer",
    (s) => void s.work("Cutting", () => lift(s, s.active!, true)),
    { icon: Scissors, keys: "Mod Shift J", when: onLayer },
  ],
  ["clear", "Clear it", clear, { icon: Eraser, keys: "Del", when: chosen }],
]);
