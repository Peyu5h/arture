import { COMMANDS } from "../commands";
import { phraseBook } from "./phrases";

const ALIASES: Record<string, string> = {
  remove: "delete",
  erase: "delete",
  "undo that": "undo",
  "go back": "undo",
  flip: "flip-x",
  mirror: "flip-x",
  lock: "lock",
  unlock: "lock",
  hide: "hide",
  show: "hide",
  "bring front": "front",
  "send back": "back",
  center: "align-center",
  "align horizontal center": "align-center",
  "align vertical center": "align-middle",
  "fit to screen": "zoom-fit",
  "new page": "page-add",
};

export const instant = phraseBook(
  // those need the panel to say which slide
  COMMANDS.filter((c) => !c.id.startsWith("slide-")),
  ALIASES,
);
