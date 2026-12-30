import { type BlobOf, MediaPool } from "../media/pool";
import type { Cut } from "../model/schema";
import { Scene } from "../render/scene";
import type { ExportSize } from "./encode";

// one frame at full size, drawn from the files themselves
export async function pictureOf(cut: Cut, frame: number, size: ExportSize, blobOf: BlobOf) {
  const pool = new MediaPool(blobOf);
  const scene = new Scene(pool);
  try {
    const problem = await scene.ready(cut, frame);
    if (problem) throw new Error(problem);
    const canvas = new OffscreenCanvas(size.w, size.h);
    scene.draw(canvas.getContext("2d", { alpha: false })!, cut, frame);
    return await canvas.convertToBlob({ type: "image/png" });
  } finally {
    scene.close();
    pool.close();
  }
}
