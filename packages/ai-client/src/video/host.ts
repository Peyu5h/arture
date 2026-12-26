import type { VisualClip } from "@arture/video";

// what only the page with the video in it can say
export interface Host {
  // the box of a clip before its scale, in the video's pixels, and how far its middle is from x, y
  size: (c: VisualClip) => { w: number; h: number; dx: number; dy: number };
  // the loudest moment, 0 to 255, in each hundredth of a second between two times of a file;
  // null while it is not known
  sound: (asset: string, from: number, to: number) => Uint8Array | null;
  playhead?: number;
  // the video's title, once somebody gave it one
  name?: string | undefined;
}
