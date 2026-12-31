import type { Layer } from "@arture/photo";
import { extent } from "@arture/photo";
import { isNode, isText } from "../node/make";
import type { Session } from "../session";

const round = (v: number) => Math.round(v * 10) / 10;

export function lineOf(s: Session, l: Layer) {
  const { w, h } = s.photo.size;
  const fills = l.type === "fill" || l.type === "adjust";
  const whole = !l.rotation && Math.abs(l.x) + Math.abs(l.y) < 1 && l.w >= w && l.h >= h;
  const at = [l.x / w, l.y / h, l.w / w, l.h / h].map((v) => round(v * 100)).join(" ");
  const bits = [
    fills || whole ? "whole picture" : `at ${at}`,
    l.rotation && `turned ${round(l.rotation)}`,
    l.flip && `mirrored ${l.flip}`,
    !l.visible && "hidden",
    l.locked && "locked",
    l.opacity < 1 && `opacity ${Math.round(l.opacity * 100)}`,
    l.blend !== "normal" && l.blend,
    l.clip && "clipped to the layer below",
    s.photo.mask(l.id) && "masked",
    l.type === "fill" && JSON.stringify(l.fill),
    l.develop && `light ${JSON.stringify(l.develop)}`,
  ];
  if (isText(l)) {
    const [run] = l.node.runs;
    const size = round((run!.size * l.h) / l.size[1] / (h / 100));
    const words = l.node.runs.map((r) => r.text).join("");
    bits.push(`says ${JSON.stringify(words.slice(0, 300))}`);
    bits.push(`${run!.font} ${run!.weight}, size ${size}, ${run!.color}, ${l.node.align}`);
  }
  const kind = isText(l) ? "words" : isNode(l) ? "shape" : l.type;
  return `${l.id} ${kind} ${JSON.stringify(l.name)}: ${bits.filter(Boolean).join(", ")}`;
}

// from the top one down, as they are listed beside the picture
export const layersOf = (s: Session) =>
  s.photo.layers
    .toReversed()
    .map((l) => lineOf(s, l))
    .join("\n");

function chosen(s: Session) {
  const box = s.chosen && extent(s.chosen);
  if (!box) return "nothing is selected";
  const { w, h } = s.chosen!;
  const at = [box.x / w, box.y / h, box.w / w, box.h / h].map((v) => Math.round(v * 100));
  return `an area is selected, inside ${at.join(" ")}`;
}

// the picture in words, for the agent
export function told(s: Session) {
  if (s.photo.empty) return "there is no picture yet";
  const { w, h } = s.photo.size;
  return [
    `${w} x ${h} px, ${chosen(s)}`,
    `the active layer is ${s.active ?? "none"}`,
    "layers, the top one first; at is x y w h:",
    layersOf(s),
  ].join("\n");
}
