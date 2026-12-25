import { Button, cn } from "@arture/ui";
import { type ClipOf, isVisual, keyed, type VisualClip, valueAt } from "@arture/video";
import { clipSize, layersAt } from "@arture/video/media";
import { Import } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { measure } from "./measure";
import { headIn } from "./playhead";
import type { Session } from "./session";
import { StageCaption } from "./stage-caption";
import { drag } from "./timeline/drag";
import { usePlaying, useSession } from "./use-session";

const NEAR = 6;
export interface Fit {
  w: number;
  h: number;
  // css pixels for one project pixel
  k: number;
}

export function Stage({
  session,
  onImport,
  onEditText,
  onEditCaption,
}: {
  session: Session;
  onImport: () => void;
  onEditText: () => void;
  onEditCaption: (id: string) => void;
}) {
  const room = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [space, setSpace] = useState({ w: 0, h: 0 });
  useSession(session);
  const { project } = session.tl.store;
  const k = Math.min(space.w / project.w, space.h / project.h);
  const fit: Fit = { w: Math.floor(project.w * k), h: Math.floor(project.h * k), k };

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e!.contentRect;
      setSpace({ w, h });
    });
    ro.observe(room.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => session.player.attach(canvas.current!), [session]);
  // sharp on dense screens, but never more pixels than the project itself has
  useEffect(() => {
    if (!fit.w) return;
    const w = Math.min(project.w, Math.round(fit.w * devicePixelRatio));
    session.player.resize(w, Math.round((w * project.h) / project.w));
  }, [session, fit.w, project.w, project.h]);

  const empty = session.tl.store.end === 0;
  return (
    <div className="absolute inset-0 p-4 max-md:p-2">
      <div ref={room} className="grid size-full place-items-center">
        <div
          className="relative"
          style={{ width: fit.w, height: fit.h, visibility: fit.w ? "visible" : "hidden" }}
        >
          <canvas
            ref={canvas}
            aria-label="Preview"
            className={cn("block size-full rounded-[2px]", empty && "opacity-0")}
          />
          {empty ? (
            <Empty session={session} onImport={onImport} />
          ) : (
            <Overlay
              session={session}
              fit={fit}
              onEditText={onEditText}
              onEditCaption={onEditCaption}
              onImport={onImport}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function Empty({ session, onImport }: { session: Session; onImport: () => void }) {
  const busy = session.importing.size > 0;
  return (
    <div className="absolute inset-0 grid place-items-center rounded-md border border-border-control border-dashed text-center">
      {busy ? (
        <p role="status" className="animate-pulse text-fg-muted text-sm">
          Reading your file
        </p>
      ) : (
        <div className="px-6">
          <p className="font-medium text-base">Start with a clip</p>
          <p className="mt-1 text-fg-muted text-sm">
            Drop video, photos or music here. Files stay on this device.
          </p>
          <Button variant="primary" size="md" className="mt-4" onClick={onImport}>
            <Import strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
            Import media
          </Button>
        </div>
      )}
    </div>
  );
}

function Overlay({
  session,
  fit,
  onEditText,
  onEditCaption,
  onImport,
}: {
  session: Session;
  fit: Fit;
  onEditText: () => void;
  onEditCaption: (id: string) => void;
  onImport: () => void;
}) {
  const [guides, setGuides] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const cut = session.cut();
  const { playing } = usePlaying(session);
  // renders again only when other clips are on show or one that moves is looked at frame by frame
  const shown = useSyncExternalStore(session.player.onFrame, () => {
    const now = layersAt(cut, Math.min(session.player.frame, session.player.end - 1));
    const moving = !playing && now.some((l) => l.clip.keys);
    return [...now.map((l) => l.clip.id), moving ? session.player.frame : ""].join(" ");
  });
  const layers = shown
    .split(" ")
    .flatMap((id) => cut.tracks.flatMap((t) => t.clips.filter((c) => c.id === id)))
    .filter(isVisual);
  // where a clip is now, which is not where its plain values say once it has keys
  const spot = (c: VisualClip) => {
    const at = headIn(session, c);
    const [x, y] = [valueAt(c, "x", at), valueAt(c, "y", at)];
    return { x, y, scale: valueAt(c, "scale", at), rotation: valueAt(c, "rotation", at) };
  };
  const change = (c: VisualClip, props: Partial<VisualClip>) => keyed(c, props, headIn(session, c));
  const box = (c: VisualClip) => {
    const size = clipSize(
      measure(),
      c,
      cut.project,
      "asset" in c ? cut.assets[c.asset] : undefined,
    );
    const { x, y, scale, rotation } = spot(c);
    const [w, h] = [size.w * scale * fit.k, size.h * scale * fit.k];
    return { w, h, x: fit.w / 2 + x * fit.k, y: fit.h / 2 + y * fit.k, rotation };
  };
  // an outline cannot keep up with a clip that moves while it plays
  const selected = layers.filter((c) => session.tl.selected.includes(c.id) && !(playing && c.keys));
  const only = selected.length === 1 ? selected[0]! : null;
  const lost = layers.find((c) => "asset" in c && session.missing.has(c.asset));

  const carry = (e: React.PointerEvent, clip: VisualClip) => {
    const from = spot(clip);
    let to = { x: from.x, y: from.y };
    const { clientX, clientY } = e;
    drag(e, {
      move(ev) {
        const x = from.x + (ev.clientX - clientX) / fit.k;
        const y = from.y + (ev.clientY - clientY) / fit.k;
        const near = NEAR / fit.k;
        const mid = { x: Math.abs(x) < near, y: Math.abs(y) < near };
        to = { x: mid.x ? 0 : Math.round(x), y: mid.y ? 0 : Math.round(y) };
        setGuides(mid);
        session.show({ clips: new Map([[clip.id, change(clip, to)]]) });
      },
      end(ok) {
        setGuides({ x: false, y: false });
        if (ok) session.apply("Move", [{ op: "update", id: clip.id, props: change(clip, to) }]);
        else session.show(null);
      },
    });
  };

  const resize = (e: React.PointerEvent, clip: VisualClip) => {
    e.stopPropagation();
    const host = (e.currentTarget as HTMLElement).closest("[data-stage]")!.getBoundingClientRect();
    const was = spot(clip);
    const cx = host.left + fit.w / 2 + was.x * fit.k;
    const cy = host.top + fit.h / 2 + was.y * fit.k;
    const from = Math.hypot(e.clientX - cx, e.clientY - cy);
    let { scale } = was;
    drag(e, {
      move(ev) {
        const by = Math.hypot(ev.clientX - cx, ev.clientY - cy) / Math.max(8, from);
        scale = Math.min(20, Math.max(0.02, Math.round(was.scale * by * 1000) / 1000));
        // exactly full size is what people aim for
        if (Math.abs(scale - 1) < 0.02) scale = 1;
        session.show({ clips: new Map([[clip.id, change(clip, { scale })]]) });
      },
      end(ok) {
        if (ok)
          session.apply("Resize", [{ op: "update", id: clip.id, props: change(clip, { scale }) }]);
        else session.show(null);
      },
    });
  };

  const hit = (e: React.MouseEvent) => {
    const host = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - host.left;
    const y = e.clientY - host.top;
    const inside = (c: VisualClip) => {
      const b = box(c);
      // the pointer turned back by the clip's own turn
      const a = (-b.rotation * Math.PI) / 180;
      const [dx, dy] = [x - b.x, y - b.y];
      const across = dx * Math.cos(a) - dy * Math.sin(a);
      const down = dx * Math.sin(a) + dy * Math.cos(a);
      return Math.abs(across) <= b.w / 2 && Math.abs(down) <= b.h / 2;
    };
    // a small selected clip under a larger one can still be picked up
    return (only && inside(only) ? only : null) ?? [...layers].reverse().find(inside);
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: direct manipulation; the timeline and inspector are the keyboard path
    <div
      data-stage
      className="absolute inset-0 touch-none"
      onPointerDown={(e) => {
        if (e.button) return;
        const c = hit(e);
        session.tl.select(c ? [c.id] : []);
        if (c) carry(e, c);
      }}
      onDoubleClick={(e) => {
        if ((hit(e) as ClipOf<"text"> | undefined)?.type === "text") onEditText();
      }}
    >
      {selected.map((c) => {
        const b = box(c);
        return (
          <div
            key={c.id}
            className="pointer-events-none absolute outline-1 outline-selection"
            style={{
              left: b.x - b.w / 2,
              top: b.y - b.h / 2,
              width: b.w,
              height: b.h,
              rotate: `${b.rotation}deg`,
            }}
          >
            {c === only &&
              [
                "-left-[5px] -top-[5px] cursor-nwse-resize",
                "-right-[5px] -top-[5px] cursor-nesw-resize",
                "-bottom-[5px] -left-[5px] cursor-nesw-resize",
                "-right-[5px] -bottom-[5px] cursor-nwse-resize",
              ].map((at) => (
                <span
                  key={at}
                  data-handle
                  onPointerDown={(e) => resize(e, c)}
                  className={cn(
                    "pointer-events-auto absolute size-2.5 border border-selection bg-canvas-page",
                    at,
                  )}
                />
              ))}
          </div>
        );
      })}
      <StageCaption session={session} fit={fit} onGuides={setGuides} onEdit={onEditCaption} />
      {guides.x && (
        <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-selection" />
      )}
      {guides.y && (
        <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-selection" />
      )}
      {lost && (
        <div
          role="alert"
          className="absolute inset-0 grid place-items-center bg-black/70 text-center text-sm text-white"
        >
          <div className="px-6">
            <p>{cut.assets[(lost as ClipOf<"video">).asset]?.name} is not on this device</p>
            <p className="mt-1 text-white/70 text-xs">
              Import the same file again to bring it back.
            </p>
            <Button className="mt-3" onPointerDown={(e) => e.stopPropagation()} onClick={onImport}>
              Find the file
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
