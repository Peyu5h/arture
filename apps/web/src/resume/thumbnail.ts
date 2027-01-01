import type { Laid } from "@arture/resume";
import { localDocs } from "@/lib/local-docs";
import { nameIt } from "./bring";
import { family } from "./page/fonts";
import type { ResumeSession } from "./session";

const WIDTH = 280;

function draw(laid: Laid) {
  const scale = WIDTH / laid.w;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = Math.round(laid.h * scale);
  const pen = canvas.getContext("2d")!;
  pen.scale(scale, scale);
  pen.fillStyle = "#ffffff";
  pen.fillRect(0, 0, laid.w, laid.h);
  for (const p of laid.pages[0]!.pieces) {
    pen.fillStyle = p.color;
    if (p.t === "box") {
      pen.beginPath();
      pen.roundRect(p.x, p.y, p.w, p.h, p.round ?? 0);
      pen.fill();
    } else {
      pen.font = `${p.size}px ${family(p.font)}`;
      pen.letterSpacing = `${p.track ?? 0}px`;
      pen.fillText(p.text, p.x, p.y);
    }
  }
  return canvas.toDataURL("image/webp", 0.85);
}

// keeps the card on the dashboard in step with the first page
export function watchThumbnail(s: ResumeSession) {
  let timer = 0;
  let edited = false;
  const run = () => {
    timer = 0;
    // deleted a moment ago
    if (!s.laid || !localDocs.get(s.id)) return;
    localDocs.setThumb(s.id, draw(s.laid));
    if (!edited) return;
    edited = false;
    localDocs.update(s.id, { blank: s.cv.empty || undefined });
    nameIt(s);
  };
  const later = () => {
    clearTimeout(timer);
    timer = window.setTimeout(run, 1000);
  };
  const changed = (_: unknown, origin: unknown) => {
    // what came out of storage is not an edit
    if (origin && typeof origin === "object" && "whenSynced" in origin) return;
    edited = true;
    later();
  };
  s.ydoc.on("update", changed);
  const hide = () => document.visibilityState === "hidden" && timer && run();
  document.addEventListener("visibilitychange", hide);
  return () => {
    s.ydoc.off("update", changed);
    document.removeEventListener("visibilitychange", hide);
    if (!timer) return;
    clearTimeout(timer);
    run();
  };
}
