import { type Layer as Out, type PixelData, writePsd } from "ag-psd";
import type { Develop } from "../model/develop";
import type { Blend } from "../model/schema";
import { toPsd as adjustmentOf } from "./adjust";
import { toPsd as blendOf } from "./blends";

export type Px = { x: number; y: number; w: number; h: number; data: Uint8ClampedArray };
export type SavedLayer = {
  name: string;
  visible: boolean;
  opacity: number;
  blend: Blend;
  clip: boolean;
  locked: boolean;
  // what it shows, or for an adjustment its settings
  px: Px | null;
  develop?: Develop;
  // white where it shows; around it, it is all hidden
  mask?: Px & { off: boolean };
};

const image = ({ w: width, h: height, data }: Px): PixelData => ({ width, height, data });
const place = ({ x, y, w, h }: Px) => ({ left: x, top: y, right: x + w, bottom: y + h });

const layerOf = (l: SavedLayer): Out => ({
  name: l.name,
  hidden: !l.visible,
  opacity: l.opacity,
  blendMode: blendOf(l.blend),
  clipping: l.clip,
  ...(l.locked && { protected: { composite: true, position: true } }),
  ...(l.px && { ...place(l.px), imageData: image(l.px) }),
  ...(l.develop && { adjustment: adjustmentOf(l.develop) ?? undefined }),
  ...(l.mask && {
    mask: {
      ...place(l.mask),
      imageData: image(l.mask),
      defaultColor: 0,
      disabled: l.mask.off,
    },
  }),
});

// layers run from the bottom; `whole` is what they look like together, for programs that show
// only that
export const savePsd = (w: number, h: number, layers: SavedLayer[], whole: Uint8ClampedArray) =>
  writePsd(
    {
      width: w,
      height: h,
      children: layers.map(layerOf),
      imageData: { width: w, height: h, data: whole },
    },
    { noBackground: true },
  );
