import { Button, cn } from "@arture/ui";
import { Import } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Ctx } from "../commands";
import { carry } from "../panel/carry";
import type { Session } from "../session";
import { useSession } from "../use-session";
import type { Fit } from "./geometry";
import type { Overlay } from "./overlay";

export function Stage({
  ctx,
  onImport,
  onTemplates,
  onMore,
}: {
  ctx: Ctx;
  onImport: () => void;
  onTemplates: () => void;
  // opens every setting of what is chosen
  onMore: () => void;
}) {
  const { session } = ctx;
  const room = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // fetched once the editor stands. not a lazy component: a text has to take the focus in the same
  // tap that adds it, and that would come a moment late
  const [Tools, setTools] = useState<typeof Overlay | null>(null);
  useEffect(() => void import("./overlay").then((m) => setTools(() => m.Overlay)), []);
  const [space, setSpace] = useState({ w: 0, h: 0, pad: 0 });
  useSession(session);
  const { project } = session.tl.store;
  const k = Math.min(space.w / project.w, space.h / project.h);
  const w = Math.floor(project.w * k);
  const fit: Fit = { w, h: Math.floor(project.h * k), k: w / project.w };

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e!.contentRect;
      setSpace({ w, h, pad: room.current!.offsetLeft });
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
    // biome-ignore lint/a11y/noStaticElementInteractions: drop target; a click in the panel adds the same thing
    <div
      className="absolute inset-0 p-4 max-md:p-2"
      onDragOver={(e) => {
        if (carry.now && !carry.now.onCut) e.preventDefault();
      }}
      onDrop={(e) => {
        const thing = carry.now;
        if (!thing || thing.onCut) return;
        e.preventDefault();
        const b = canvas.current!.getBoundingClientRect();
        const [x, y] = [e.clientX - b.left - fit.w / 2, e.clientY - b.top - fit.h / 2];
        thing.drop({ start: session.player.frame, at: { x: x / fit.k, y: y / fit.k } });
      }}
    >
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
          {empty && <Empty session={session} onImport={onImport} onTemplates={onTemplates} />}
        </div>
      </div>
      {Tools && !empty && fit.w > 0 && (
        <Tools ctx={ctx} fit={fit} space={space} onImport={onImport} onMore={onMore} />
      )}
    </div>
  );
}

function Empty({
  session,
  onImport,
  onTemplates,
}: {
  session: Session;
  onImport: () => void;
  onTemplates: () => void;
}) {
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
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button variant="primary" size="md" onClick={onImport}>
              <Import strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
              Import media
            </Button>
            <Button size="md" onClick={onTemplates}>
              Start from a template
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
