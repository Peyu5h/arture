const mac = () => typeof navigator !== "undefined" && /Mac|iP/.test(navigator.platform);
export function keyLabel(keys?: string) {
  if (!keys) return undefined;
  const m = mac();
  const map: Record<string, string> = m
    ? { Mod: "⌘", Shift: "⇧", Alt: "⌥", Del: "⌫" }
    : { Mod: "Ctrl", Shift: "Shift", Alt: "Alt", Del: "Del" };
  return keys
    .split(" ")
    .map((k) => map[k] ?? k)
    .join(m ? "" : "+");
}
