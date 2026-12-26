import { templateCut, type VideoTemplate } from "@arture/video/library";
import { compose } from "@arture/video/media";
import { ensureFont } from "@/lib/font-catalogue";
import { media } from "../media-store";
import { typeIn } from "../type-in";

// a template with its sample pictures and typefaces, ready to be drawn at any moment
export async function filmOf(t: VideoTemplate, width: number) {
  const cut = templateCut(t);
  const pictures = new Map<string, ImageBitmap>();
  await Promise.all([
    ...typeIn(cut).map((c) => ensureFont(c.font)),
    ...Object.values(cut.assets).map(async (a) => {
      const file = a.kind === "image" && (await media.get(a.id));
      if (file)
        pictures.set(
          a.id,
          await createImageBitmap(file, {
            resizeWidth: Math.min(a.w, Math.round(width * 2)),
            resizeQuality: "high",
          }),
        );
    }),
  ]);
  const k = width / cut.project.w;
  return (ctx: CanvasRenderingContext2D, seconds: number) => {
    ctx.setTransform(k, 0, 0, k, 0, 0);
    compose(ctx, cut, Math.floor(seconds * cut.project.fps), (c) =>
      "asset" in c ? (pictures.get(c.asset) ?? null) : null,
    );
  };
}
