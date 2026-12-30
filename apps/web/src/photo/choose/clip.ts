import { extent } from "@arture/photo";
import { toast } from "@arture/ui";
import { encode, render } from "../export/render";
import type { Session } from "../session";

// what is chosen, or the whole picture, for the clipboard
export async function copy(s: Session) {
  const { chosen, photo } = s;
  const png = async () => {
    const canvas = await render(s, 1);
    let { w, h } = photo.size;
    let [x, y] = [0, 0];
    const ctx = canvas.getContext("2d")!;
    if (chosen) {
      const only = new OffscreenCanvas(chosen.w, chosen.h);
      const px = new ImageData(chosen.w, chosen.h);
      for (let i = 0; i < chosen.data.length; i++) px.data[i * 4 + 3] = chosen.data[i]!;
      only.getContext("2d")!.putImageData(px, 0, 0);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(only, 0, 0, w, h);
      const k = w / chosen.w;
      const e = extent(chosen)!;
      [x, y] = [Math.floor(e.x * k), Math.floor(e.y * k)];
      [w, h] = [Math.ceil(e.w * k), Math.ceil(e.h * k)];
    }
    const out = document.createElement("canvas");
    [out.width, out.height] = [w, h];
    out.getContext("2d")!.drawImage(canvas, -x, -y);
    return encode(out, "png", 100);
  };
  try {
    // given at once, as some browsers only allow it right after the keys were pressed
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png() })]);
    toast(chosen ? "Copied what is chosen" : "Copied the picture");
  } catch {
    toast.error("Could not copy", { description: "This browser does not allow it here." });
  }
}
