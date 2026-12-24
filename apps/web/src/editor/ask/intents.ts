import { COMMANDS, type Command } from "../commands";

// words that do not change which command is meant
const FILLER = /\b(please|pls|the|this|that|it|them|these|those|selection|selected|layers?|now)\b/g;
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

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/centre/g, "center")
    .replace(/[^a-z0-9% ]+/g, " ")
    .replace(FILLER, " ")
    .replace(/\s+/g, " ")
    .trim();

const BY_PHRASE = new Map<string, Command>();
for (const c of COMMANDS) {
  // those need the panel to say which slide
  if (c.id.startsWith("slide-")) continue;
  BY_PHRASE.set(norm(c.label), c);
  BY_PHRASE.set(norm(c.id.replace(/-/g, " ")), c);
}
for (const [phrase, id] of Object.entries(ALIASES)) {
  const c = COMMANDS.find((x) => x.id === id);
  if (c) BY_PHRASE.set(norm(phrase), c);
}

// short editor commands typed into the chat run here without a model; the rest goes to the agent
export function instant(text: string): Command | null {
  const t = norm(text);
  if (!t || t.split(" ").length > 4) return null;
  return BY_PHRASE.get(t) ?? null;
}
