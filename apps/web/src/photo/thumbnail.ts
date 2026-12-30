import { localDocs } from "@/lib/local-docs";
import { whole } from "./reading";
import type { Session } from "./session";

const SIZE = 320;

// keeps the card on the dashboard showing the picture as it is
export function watchThumbnail(s: Session) {
  const canvas = document.createElement("canvas");
  let timer = 0;
  let edited = false;
  const run = () => {
    const px = !s.before && s.renderer?.complete && whole(s, SIZE);
    if (!px) return later();
    [canvas.width, canvas.height] = [px.width, px.height];
    canvas.getContext("2d")!.putImageData(px, 0, 0);
    localDocs.setThumb(s.id, canvas.toDataURL("image/webp", 0.8));
    // opening alone is not an edit, so it must not move the photo to the top
    if (edited) localDocs.update(s.id, s.photo.size);
    edited = false;
  };
  const later = () => {
    clearTimeout(timer);
    if (!s.photo.empty) timer = window.setTimeout(run, 1200);
  };
  later();
  const off = s.photo.onChange(() => {
    edited = true;
    later();
  });
  return () => {
    off();
    clearTimeout(timer);
  };
}
