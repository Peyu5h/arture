import { COMMANDS } from "../commands";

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

type Named = { id: string; label: string };
// short editor commands typed into the chat run here without a model; the rest goes to the agent
export function phraseBook<C extends Named>(commands: readonly C[], other: Record<string, string>) {
  const by = new Map<string, C>();
  for (const c of commands) {
    by.set(norm(c.label), c);
    by.set(norm(c.id.replace(/-/g, " ")), c);
  }
  for (const [phrase, id] of Object.entries(other)) {
    const c = commands.find((x) => x.id === id);
    if (c) by.set(norm(phrase), c);
  }
  return (text: string): C | null => {
    const t = norm(text);
    if (!t || t.split(" ").length > 4) return null;
    return by.get(t) ?? null;
  };
}

export const instant = phraseBook(
  // those need the panel to say which slide
  COMMANDS.filter((c) => !c.id.startsWith("slide-")),
  ALIASES,
);
