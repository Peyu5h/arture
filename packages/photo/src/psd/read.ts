import {
  type Color,
  initializeCanvas,
  type Layer,
  type Psd,
  type ReadOptions,
  readPsd,
} from "ag-psd";
import type { NewLayer } from "../model/edits";
import { SIDE } from "../model/schema";
import { fromPsd as developOf } from "./adjust";
import { fromPsd as blendOf } from "./blends";
import { maskTiles, type Tiles, tilesOf } from "./pixels";

export type ReadLayer = {
  layer: NewLayer;
  pixels: Tiles;
  mask?: { base: 0 | 1; pieces: Tiles };
};
export type OpenedPsd = {
  w: number;
  h: number;
  // from the bottom
  layers: ReadLayer[];
  // what did not come along, in plain words
  lost: string[];
};

// px are read into plain memory, with no canvas behind them
initializeCanvas(
  () => {
    throw new Error("There is no canvas here.");
  },
  (width, height) =>
    ({ width, height, data: new Uint8ClampedArray(width * height * 4) }) as ImageData,
);

const OPTIONS: ReadOptions = {
  ...{ useImageData: true, skipThumbnail: true, skipLinkedFilesData: true },
  ...{ skipCompositeImageData: true, imageResourcesWhitelist: [], totalMemoryLimit: 1.2e9 },
};
type Group = { visible: boolean; opacity: number };

const hex = (c: Color) => {
  if (!("r" in c)) return null;
  const rgb = [c.r, c.g, c.b].map((v) => Math.round(Math.min(255, Math.max(0, v))));
  return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

function sizeOf(bytes: ArrayBuffer) {
  const v = new DataView(bytes);
  if (bytes.byteLength < 26 || v.getUint32(0) !== 0x38425053)
    throw new Error("This is not a Photoshop file.");
  return { w: v.getUint32(18), h: v.getUint32(14) };
}

export function openPsd(bytes: ArrayBuffer): OpenedPsd {
  const { w, h } = sizeOf(bytes);
  if (Math.max(w, h) > SIDE)
    throw new Error(`It is ${w} × ${h} px, and ${SIDE} px a side is the most that can be edited.`);
  const psd = readPsd(bytes, OPTIONS);
  const lost = new Set<string>();
  const layers = opened(psd, psd.children ?? [], { visible: true, opacity: 1 }, lost);
  return { w, h, layers: layers.length ? layers : [flat(psd)], lost: [...lost] };
}

// a file without layers holds one picture, which is read only then
function flat({ imageData }: Psd): ReadLayer {
  if (!imageData) throw new Error("There is no picture in it.");
  const layer = { type: "paint", name: "Background", locked: true } as const;
  return { layer, pixels: tilesOf(imageData) };
}

// what is in groups comes out of them, looking as it did there
function opened(psd: Psd, list: Layer[], group: Group, lost: Set<string>): ReadLayer[] {
  return list.flatMap((l) => {
    const own = { visible: group.visible && !l.hidden, opacity: group.opacity * (l.opacity ?? 1) };
    if (!l.children) return layerOf(psd, l, own, lost) ?? [];
    lost.add("the groups, whose layers now lie one over another");
    if (l.mask || !blendOf(l.blendMode).exact) lost.add("masks and blending of groups");
    return opened(psd, l.children, own, lost);
  });
}

function layerOf(psd: Psd, l: Layer, { visible, opacity }: Group, lost: Set<string>) {
  const { blend, exact } = blendOf(l.blendMode);
  if (!exact) lost.add(`the blend mode ${l.blendMode}, for which the nearest is used`);
  if (l.effects && !l.effects.disabled) lost.add("shadows, outlines and other effects of layers");
  if (l.text) lost.add("text that can be typed in, which is now a picture");
  const base = {
    name: (l.name || "Layer").slice(0, 120),
    ...{ visible, blend, clip: !!l.clipping },
    opacity: Math.min(1, opacity * (l.fillOpacity ?? 1)),
    locked: !!(l.protected?.all || l.protected?.position || l.protected?.composite),
    ...(l.mask?.disabled && { maskOff: true }),
  };
  const whole = { x: 0, y: 0, w: psd.width, h: psd.height };
  const made = (layer: NewLayer, box: typeof whole, pixels: Tiles = []): ReadLayer => {
    const size: [number, number] = [box.w, box.h];
    return { layer: { ...layer, ...box, size }, pixels, ...maskOf(l, box, lost) };
  };
  if (l.adjustment) {
    const develop = developOf(l.adjustment);
    if (develop) return made({ ...base, type: "adjust", develop }, whole);
    lost.add("some adjustment layers");
    return null;
  }
  const { imageData } = l;
  if (imageData?.width && imageData.height) {
    const box = { x: l.left ?? 0, y: l.top ?? 0, w: imageData.width, h: imageData.height };
    return made({ ...base, type: "paint" }, box, tilesOf(imageData));
  }
  const fill = l.vectorFill?.type === "color" && !l.vectorMask ? hex(l.vectorFill.color) : null;
  if (fill) return made({ ...base, type: "fill", fill }, whole);
  if (l.vectorFill) lost.add("some colour and gradient layers");
  // an empty layer somebody meant to paint on
  return l.vectorFill ? null : made({ ...base, type: "paint" }, whole);
}

function maskOf(
  { mask: m }: Layer,
  box: { x: number; y: number; w: number; h: number },
  lost: Set<string>,
) {
  if (!m) return {};
  if (m.userMaskFeather || (m.userMaskDensity ?? 1) < 1) lost.add("feather and density of masks");
  const base = m.defaultColor ? 1 : 0;
  const corner: [number, number] = [(m.left ?? 0) - box.x, (m.top ?? 0) - box.y];
  return { mask: { base, pieces: maskTiles(m.imageData, corner, [box.w, box.h], base) } as const };
}
