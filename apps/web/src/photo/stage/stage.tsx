import { useEffect, useRef, useState } from "react";
import { Outline } from "../choose/outline";
import { PhotoMenu, PICTURE_ACTIONS } from "../menu";
import { Typing } from "../node/typing";
import { Ring } from "../paint/ring";
import type { Session } from "../session";
import { Cropping } from "./cropping";
import { Frame } from "./frame";
import { bindStage, locate } from "./input";
import { type Guides, layerAt } from "./move";

// the colour behind an element, which goes along with the theme
function backOf(el: Element) {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  let had = "";
  let rgb: number[] = [];
  return () => {
    const now = getComputedStyle(el).backgroundColor;
    if (now === had) return rgb;
    had = c.fillStyle = now;
    c.fillRect(0, 0, 1, 1);
    rgb = [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => v / 255);
    return rgb;
  };
}
const SQUARES = [0.88, 0.88, 0.88];

// px drawn at once
const MOST = 6e6;
// the picture and everything that is done right on it
export function Stage({ s }: { s: Session }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [guides, setGuides] = useState<Guides | null>(null);

  useEffect(() => {
    const el = box.current!;
    // one of its own each time, as a canvas that gave its graphics card back cannot have it again
    const c = document.createElement("canvas");
    c.className = "absolute inset-0 size-full";
    c.setAttribute("role", "img");
    c.setAttribute("aria-label", "Photo");
    try {
      s.attach(c);
      el.prepend(c);
    } catch (e) {
      setFailed(e instanceof Error ? e.message : String(e));
      return;
    }
    let frame = 0;
    const paper = backOf(el);
    let still = false;
    const draw = () => {
      frame = 0;
      const again = still;
      still = true;
      const { camera, renderer } = s;
      if (!renderer || !camera.w || !camera.h || s.photo.empty) return;
      // a very large window is drawn a little coarser, or the graphics card runs out of room
      const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(MOST / (camera.w * camera.h)));
      const view = {
        x: camera.x,
        y: camera.y,
        zoom: camera.zoom * dpr,
        w: Math.round(camera.w * dpr),
        h: Math.round(camera.h * dpr),
      };
      const ants = s.chosen && { chosen: s.chosen, time: calm ? 0 : performance.now() / 600 };
      renderer.show(
        { view, ants, paper: paper(), squares: SQUARES, unit: dpr, frame: s.cut?.box },
        again,
      );
      c.dataset.ready = String(renderer.complete);
    };
    const later = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const off = s.onDraw(() => {
      still = false;
      later();
    });
    // the edge of what is chosen moves, and nothing else has to be drawn for that
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = setInterval(() => {
      if (!s.chosen || calm || document.hidden) return;
      still ||= !frame;
      later();
    }, 120);
    const watch = new ResizeObserver(([e]) => {
      const { width, height } = e!.contentRect;
      s.camera.resize(width, height, s.photo.size);
      later();
    });
    watch.observe(el);
    const themed = new MutationObserver(later);
    themed.observe(document.documentElement, { attributes: true });
    const lost = (e: Event) => {
      e.preventDefault();
      c.hidden = true;
      setFailed("The graphics card was reset. Reload the page to go on, nothing is lost.");
    };
    c.addEventListener("webglcontextlost", lost);
    const unbind = bindStage(s, el, setGuides);
    return () => {
      unbind();
      c.removeEventListener("webglcontextlost", lost);
      off();
      clearInterval(step);
      watch.disconnect();
      themed.disconnect();
      cancelAnimationFrame(frame);
      s.detach();
      c.remove();
    };
  }, [s]);

  return (
    <PhotoMenu
      s={s}
      label="Picture actions"
      ids={PICTURE_ACTIONS}
      onAim={(e) => {
        // a long press of a finger is a slow stroke
        if (e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === "touch")
          return e.preventDefault();
        const under = s.tool === "move" && layerAt(s, locate(s, e.currentTarget)(e));
        if (under) s.pick(under.id);
      }}
    >
      <div ref={box} data-stage className="absolute inset-0 touch-none overflow-hidden bg-canvas">
        {failed && (
          <p role="alert" className="grid size-full place-items-center p-6 text-center text-sm">
            {failed}
          </p>
        )}
        <Outline s={s} />
        <Ring s={s} />
        {s.cut && <Cropping s={s} />}
        {s.typing && <Typing key={s.typing} s={s} id={s.typing} />}
        {s.tool === "move" && !s.typing && !s.busy && (
          <Frame s={s} guides={guides} at={(e) => locate(s, box.current!)(e)} />
        )}
      </div>
    </PhotoMenu>
  );
}
