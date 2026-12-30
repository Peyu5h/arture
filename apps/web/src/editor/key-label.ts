const ARROWS = { Left: "←", Right: "→", Up: "↑", Down: "↓" };
const MAC = { Mod: "⌘", Shift: "⇧", Alt: "⌥", Del: "⌫" };
const mac = () => typeof navigator !== "undefined" && /Mac|iP/.test(navigator.platform);

export function keyLabel(keys?: string) {
  if (!keys) return undefined;
  const m = mac();
  const names: Record<string, string> = { ...ARROWS, ...(m ? MAC : { Mod: "Ctrl" }) };
  return keys
    .split(" ")
    .map((k) => names[k] ?? k)
    .join(m ? "" : "+");
}
