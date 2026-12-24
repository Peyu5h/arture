export type Act =
  | "next"
  | "back"
  | "first"
  | "last"
  | "black"
  | "leave"
  | "full"
  | "window"
  | "goto"
  | { digit: string };

// remotes send page up and page down, and a full stop or b for black
const KEYS: Record<string, Act> = {
  ArrowRight: "next",
  ArrowDown: "next",
  PageDown: "next",
  n: "next",
  ArrowLeft: "back",
  ArrowUp: "back",
  PageUp: "back",
  Backspace: "back",
  p: "back",
  Home: "first",
  End: "last",
  b: "black",
  ".": "black",
  f: "full",
  s: "window",
  Escape: "leave",
};

type Key = Pick<KeyboardEvent, "key" | "shiftKey" | "metaKey" | "ctrlKey" | "altKey">;

// `typed` is the number so far, which Enter goes to
export function actFor(e: Key, typed: string): Act | null {
  if (e.metaKey || e.ctrlKey || e.altKey) return null;
  if (/^\d$/.test(e.key)) return { digit: e.key };
  if (e.key === "Enter") return typed ? "goto" : "next";
  if (e.key === " ") return e.shiftKey ? "back" : "next";
  return KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key] ?? null;
}
