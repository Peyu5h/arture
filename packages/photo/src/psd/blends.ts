import type { BlendMode } from "ag-psd";
import type { Blend } from "../model/schema";

export const toPsd = (b: Blend): BlendMode =>
  b === "add" ? "linear dodge" : (b.replace("-", " ") as BlendMode);

// those that are not known here become the nearest that is
const NEAREST: Partial<Record<BlendMode, Blend>> = {
  "linear dodge": "add",
  "pass through": "normal",
  "darker color": "darken",
  "lighter color": "lighten",
  "linear burn": "color-burn",
  "vivid light": "hard-light",
  "linear light": "hard-light",
  "pin light": "hard-light",
  "hard mix": "hard-light",
};
const SAME = new Set<string>([
  ...["normal", "darken", "multiply", "color-burn", "lighten", "screen", "color-dodge"],
  ...["overlay", "soft-light", "hard-light", "difference", "exclusion"],
  ...["hue", "saturation", "color", "luminosity"],
]);
export function fromPsd(b: BlendMode = "normal"): { blend: Blend; exact: boolean } {
  const own = b.replace(" ", "-");
  if (SAME.has(own)) return { blend: own as Blend, exact: true };
  return {
    blend: NEAREST[b] ?? "normal",
    exact: b === "linear dodge" || b === "pass through",
  };
}
