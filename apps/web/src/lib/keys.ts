import { typing } from "@/editor/on";

const CODE: Record<string, string> = {
  "=": "Equal",
  "-": "Minus",
  "[": "BracketLeft",
  "]": "BracketRight",
  "\\": "Backslash",
  Left: "ArrowLeft",
  Right: "ArrowRight",
  Up: "ArrowUp",
  Down: "ArrowDown",
};

// whether these are the keys a command goes by, like "Mod Shift Z"
export function matches(e: KeyboardEvent, keys: string) {
  const parts = keys.split(" ");
  const key = parts.at(-1)!;
  if ((e.metaKey || e.ctrlKey) !== parts.includes("Mod")) return false;
  if (e.shiftKey !== parts.includes("Shift") || e.altKey !== parts.includes("Alt")) return false;
  if (key === "Del") return e.key === "Delete" || e.key === "Backspace";
  if (/^[A-Z]$/.test(key)) return e.code === `Key${key}`;
  if (/^\d$/.test(key)) return e.code === `Digit${key}`;
  return e.code === (CODE[key] ?? key);
}

// a slider or a choice beside the picture needs few keys itself; the rest go on working
const PLAIN = /^(radio|checkbox|range|color)$/;
const OWN = /^(Arrow|Home$|End$|Page|Enter$|Tab$)/;
export function taken(target: EventTarget | null, code = "") {
  if (!(target instanceof HTMLInputElement) || !PLAIN.test(target.type)) return typing(target);
  if (typing(target.parentElement)) return true;
  return OWN.test(code) || (code === "Space" && target.type === "checkbox");
}
