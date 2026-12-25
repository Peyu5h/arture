import { typing } from "@/editor/on";
import { addFiles } from "./add-media";
import { paste } from "./clipboard";
import { COMMANDS, type Ctx } from "./commands";

const CODE: Record<string, string> = {
  "=": "Equal",
  "-": "Minus",
  Left: "ArrowLeft",
  Right: "ArrowRight",
  Up: "ArrowUp",
  Down: "ArrowDown",
};

export function matches(e: KeyboardEvent, keys: string) {
  const parts = keys.split(" ");
  const key = parts.at(-1)!;
  if ((e.metaKey || e.ctrlKey) !== parts.includes("Mod")) return false;
  if (e.shiftKey !== parts.includes("Shift") || e.altKey) return false;
  if (key === "Del") return e.key === "Delete" || e.key === "Backspace";
  if (/^[A-Z]$/.test(key)) return e.code === `Key${key}`;
  if (/^\d$/.test(key)) return e.code === `Digit${key}`;
  return e.code === (CODE[key] ?? key);
}

const MAC: Record<string, string> = { Mod: "⌘", Shift: "⇧", Del: "⌫" };
const PC: Record<string, string> = { Mod: "Ctrl" };
const ARROW: Record<string, string> = { Left: "←", Right: "→", Up: "↑", Down: "↓" };
export function keyLabel(keys: string | undefined) {
  if (!keys) return undefined;
  const mac = /Mac|iP/.test(navigator.platform);
  const names = { ...ARROW, ...(mac ? MAC : PC) };
  return keys
    .split(" ")
    .map((k) => names[k] ?? k)
    .join(mac ? "" : "+");
}

// a slider or a choice beside the picture needs few keys itself; the rest go on working
const PLAIN = /^(radio|checkbox|range|color)$/;
const OWN = /^(Arrow|Home$|End$|Page|Enter$|Tab$)/;
function taken(target: EventTarget | null, code = "") {
  if (!(target instanceof HTMLInputElement) || !PLAIN.test(target.type)) return typing(target);
  if (typing(target.parentElement)) return true;
  return OWN.test(code) || (code === "Space" && target.type === "checkbox");
}

export function bindKeys(ctx: () => Ctx | null) {
  const ac = new AbortController();
  window.addEventListener(
    "keydown",
    (e) => {
      const c = ctx();
      if (!c || taken(e.target, e.code) || e.defaultPrevented) return;
      if (e.key === "Escape") return c.session.tl.select([]);
      // a button reached by keyboard keeps its own space; one that was clicked does not
      if (e.code === "Space" && e.target instanceof HTMLButtonElement)
        if (e.target.matches(":focus-visible")) return;
      const cmd = COMMANDS.find((k) => k.keys && matches(e, k.keys));
      // the browser's own paste event follows, which may carry files
      if (!cmd || cmd.id === "paste") return;
      // space and the arrows would also press the focused button or scroll
      e.preventDefault();
      if (cmd.when?.(c) ?? true) cmd.run(c);
    },
    { signal: ac.signal },
  );
  window.addEventListener(
    "paste",
    (e) => {
      const c = ctx();
      if (!c || taken(e.target)) return;
      const files = [...(e.clipboardData?.files ?? [])];
      if (files.length) void addFiles(c.session, files, "timeline");
      else paste(c);
    },
    { signal: ac.signal },
  );
  return () => ac.abort();
}
