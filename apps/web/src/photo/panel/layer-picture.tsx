import type { Layer } from "@arture/photo";
import { Shapes, SlidersHorizontal, Type } from "lucide-react";
import { useEffect, useRef } from "react";
import { cssOf } from "../fill-css";
import type { Session } from "../session";

const SIDE = 64;
const ic = { size: 14, strokeWidth: 1.5, "aria-hidden": true } as const;

// a small picture of what a layer or its mask holds, drawn again only when that changes
export function LayerPicture({
  s,
  layer,
  on,
}: {
  s: Session;
  layer: Layer;
  on: "pixels" | "mask";
}) {
  if (on === "pixels") {
    if (layer.type === "adjust") return <SlidersHorizontal {...ic} />;
    if (layer.type === "node")
      return layer.node.type === "text" ? <Type {...ic} /> : <Shapes {...ic} />;
    if (layer.type === "fill")
      return <span className="size-full" style={{ background: cssOf(layer.fill) }} />;
  }
  return <Drawn s={s} layer={layer} on={on} />;
}

function Drawn({ s, layer, on }: { s: Session; layer: Layer; on: "pixels" | "mask" }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mask = on === "mask" ? s.photo.mask(layer.id) : null;
  const pieces = [...(mask?.pieces ?? s.photo.pixels(layer.id)).values()].join();
  const of = `${layer.type === "picture" ? layer.asset : ""} ${layer.size} ${mask?.base} ${pieces}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: `of` says all that shows
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const px = s.renderer?.small(layer, on, SIDE);
      const c = canvas.current;
      if (!px || !c) return;
      [c.width, c.height] = [px.width, px.height];
      c.getContext("2d")!.putImageData(px, 0, 0);
      off();
    };
    // what is still on its way asks for another drawing once it is there
    const off = s.onDraw(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    });
    frame = requestAnimationFrame(draw);
    return () => {
      off();
      cancelAnimationFrame(frame);
    };
  }, [s, on, of]);
  return <canvas ref={canvas} aria-hidden className="max-h-full max-w-full" />;
}
