import type { OpenedPsd, ReadLayer, SavedLayer } from "@arture/photo/psd";

export type ToWorker =
  | { kind: "open"; bytes: ArrayBuffer }
  | { kind: "save"; w: number; h: number; layers: SavedLayer[]; whole: Uint8ClampedArray };
export type FromWorker =
  | { kind: "layer"; read: ReadLayer }
  // after its layers
  | ({ kind: "opened" } & Omit<OpenedPsd, "layers">)
  | { kind: "saved"; bytes: ArrayBuffer }
  | { kind: "failed"; error: string };
