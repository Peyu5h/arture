import { Scene } from "@arture/video/media";
import { localDocs } from "@/lib/local-docs";
import type { Session } from "./session";

const SIZE = 320;

// keeps the dashboard card showing an early frame of the edit
export function watchThumbnail(session: Session) {
  const scene = new Scene(session.pool);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  let timer = 0;
  let edited = false;
  let busy = false;

  const later = () => {
    clearTimeout(timer);
    timer = window.setTimeout(run, 1200);
  };
  const run = async () => {
    // decoding for a card must not get in the way of playing
    if (busy || session.gesture || session.player.getState().playing) return later();
    const cut = session.tl.store.cut();
    const { w, h, fps } = cut.project;
    const { end } = session.tl.store;
    if (end) {
      busy = true;
      const k = SIZE / Math.max(w, h);
      canvas.width = Math.round(w * k);
      canvas.height = Math.round(h * k);
      const at = Math.min(fps, Math.floor(end / 3));
      await scene.ready(cut, at);
      scene.draw(ctx, cut, at);
      scene.close();
      localDocs.setThumb(session.id, canvas.toDataURL("image/webp", 0.8));
      busy = false;
    }
    // opening alone is not an edit, so it must not move the project to the top
    if (edited) localDocs.update(session.id, { w, h });
    edited = false;
  };
  later();
  const off = session.tl.store.subscribe(() => {
    edited = true;
    later();
  });
  return () => {
    off();
    clearTimeout(timer);
    scene.close();
  };
}
