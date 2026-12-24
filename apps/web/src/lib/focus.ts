import { focusPoint } from "@arture/engine";
import { sample } from "./pixels";

// 64px on the long side is enough to find the subject and costs well under a millisecond
export function autoFocus(src: CanvasImageSource) {
  const p = sample(src, 64);
  return p ? focusPoint(p.data, p.width, p.height) : { x: 0.5, y: 0.5 };
}
