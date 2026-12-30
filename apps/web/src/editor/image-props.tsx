"use client";

import { fitRect, sourceSize } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { Button, NumberField, SegmentedControl, toast } from "@arture/ui";
import { Crosshair, ScanSearch, ZoomIn } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { autoFocus } from "@/lib/focus";
import { images } from "@/lib/images";
import { isPhoto } from "./edit-image";
import { Section } from "./panel-parts";
import { PhotoAdjust } from "./photo-adjust";
import { PhotoEdits } from "./photo-edits";

type Crop = { x: number; y: number; zoom: number };
const CENTRE: Crop = { x: 0.5, y: 0.5, zoom: 1 };
const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
const clamp = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;

type Props = {
  n: NodeOf<"image">;
  onCommit: (label: string, p: Record<string, unknown>) => void;
};

function useSource(asset: string) {
  const [, redraw] = useState(0);
  useEffect(() => {
    const off = images.onLoad(() => redraw((v) => v + 1));
    return () => {
      off();
    };
  }, []);
  return images.get(asset);
}

export function ImageProps({ n, onCommit }: Props) {
  const src = useSource(n.asset);
  if (!isPhoto(n)) return null;
  return (
    <>
      <Section>
        <PhotoEdits n={n} src={src} />
        <OpenInPhoto n={n} />
      </Section>
      <Section>
        <PhotoAdjust n={n} onCommit={onCommit} />
      </Section>
    </>
  );
}

// layers, brushes and finer light than the panel has
function OpenInPhoto({ n }: { n: NodeOf<"image"> }) {
  const router = useRouter();
  const { docId } = useParams<{ docId: string }>();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    const { toPhoto } = await import("@/lib/photo-trip");
    const href = await toPhoto(docId, n);
    if (href) return router.push(href);
    setBusy(false);
    toast.error("The photo could not be read", {
      description: "Check your connection, or add it again from your device.",
    });
  };
  return (
    <Button className="mt-1.5 w-full text-xs" disabled={busy || n.locked} onClick={() => void go()}>
      Open in photo editor
    </Button>
  );
}

// how the picture sits in its frame
export function Framing({ n, onCommit }: Props) {
  const src = useSource(n.asset);
  const crop = n.crop ?? CENTRE;
  const set = (label: string, c: Partial<Crop>) =>
    onCommit(label, { fit: "crop", crop: { ...crop, ...c } });
  return (
    <>
      <SegmentedControl
        label="Image fit"
        className="w-full [&>*]:flex-1"
        value={n.fit}
        items={[
          { value: "crop", label: "Fill" },
          { value: "fit", label: "Fit" },
          { value: "fill", label: "Stretch" },
        ]}
        onChange={(fit) => onCommit("Image fit", { fit })}
      />
      {n.fit === "crop" && (
        <>
          <FocusPad n={n} src={src} crop={crop} onPick={(x, y) => set("Crop focus", { x, y })} />
          <div className="grid grid-cols-2 gap-1">
            <NumberField
              label="Zoom"
              glyph={<ZoomIn {...icon} />}
              value={Math.round(crop.zoom * 100)}
              min={100}
              max={800}
              onCommit={(z) => set("Zoom", { zoom: z / 100 })}
            />
            <button
              type="button"
              disabled={!src}
              onClick={() => src && set("Auto focus", autoFocus(src))}
              className="flex h-7 items-center justify-center gap-1.5 rounded-sm border border-border text-xs hover:bg-surface-hover active:bg-surface-active focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
            >
              <ScanSearch {...icon} />
              Auto focus
            </button>
          </div>
        </>
      )}
    </>
  );
}

// the whole photo with the part the frame shows; click or drag to move the focus, arrows nudge
function FocusPad({
  n,
  src,
  crop,
  onPick,
}: {
  n: NodeOf<"image">;
  src: CanvasImageSource | undefined;
  crop: Crop;
  onPick: (x: number, y: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const size = src ? sourceSize(src) : { w: 0, h: 0 };
  const url = src && "src" in src ? (src as HTMLImageElement).src : undefined;
  if (!url || !size.w)
    return <div aria-hidden className="h-28 animate-pulse rounded-sm bg-surface-hover" />;
  const at = drag ?? crop;
  const r = fitRect(size.w, size.h, n.w, n.h, "crop", { ...crop, ...at });
  const pick = (e: React.PointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    return { x: clamp((e.clientX - b.left) / b.width), y: clamp((e.clientY - b.top) / b.height) };
  };
  return (
    <div
      ref={box}
      role="slider"
      tabIndex={0}
      aria-label="Crop focus"
      aria-valuenow={Math.round(at.x * 100)}
      aria-valuetext={`${Math.round(at.x * 100)}% across, ${Math.round(at.y * 100)}% down`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag(pick(e));
      }}
      onPointerMove={(e) => drag && setDrag(pick(e))}
      onPointerUp={(e) => {
        if (!drag) return;
        const p = pick(e);
        setDrag(null);
        onPick(p.x, p.y);
      }}
      onKeyDown={(e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
          e.key
        ];
        if (!d) return;
        e.preventDefault();
        const step = e.shiftKey ? 0.1 : 0.02;
        onPick(clamp(crop.x + d[0]! * step), clamp(crop.y + d[1]! * step));
      }}
      className="relative mx-auto cursor-crosshair touch-none select-none overflow-hidden rounded-sm border border-border focus-visible:outline-2 focus-visible:outline-ring"
      style={{
        aspectRatio: `${size.w} / ${size.h}`,
        width: `min(100%, ${(160 * size.w) / size.h}px)`,
      }}
    >
      {/* biome-ignore lint/performance/noImgElement: a local blob url, not an optimisable asset */}
      <img src={url} alt="" draggable={false} className="size-full object-fill" />
      <div
        aria-hidden
        className="absolute border border-white outline-[999px] outline-black/45 outline-solid"
        style={{
          left: `${(r.sx / size.w) * 100}%`,
          top: `${(r.sy / size.h) * 100}%`,
          width: `${(r.sw / size.w) * 100}%`,
          height: `${(r.sh / size.h) * 100}%`,
        }}
      />
      <Crosshair
        aria-hidden
        size={16}
        strokeWidth={1.5}
        className="-translate-1/2 absolute text-white"
        style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%` }}
      />
    </div>
  );
}
