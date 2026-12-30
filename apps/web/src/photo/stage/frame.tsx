import { canMove } from "@arture/photo";
import { useEffect, useRef } from "react";
import type { Session } from "../session";
import { cursorOf, PULLS } from "./geometry";
import { type Guides, type Locate, pull, turnBy } from "./move";

const TURN = 26;

// the box round the active layer, with handles to pull and to turn it. it follows the picture
// without react
export function Frame({ s, at, guides }: { s: Session; at: Locate; guides: Guides | null }) {
  const box = useRef<HTMLDivElement>(null);
  const { layer } = s;
  const shown = canMove(layer);
  useEffect(() => {
    if (!shown) return;
    const put = () => {
      const { layer } = s;
      const el = box.current;
      if (!layer || !el) return;
      const l = s.seen(layer);
      const { zoom } = s.camera;
      const m = s.camera.toWindow({ x: l.x + l.w / 2, y: l.y + l.h / 2 });
      const [w, h] = [l.w * zoom, l.h * zoom];
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      el.style.transform = `translate(${m.x - w / 2}px, ${m.y - h / 2}px) rotate(${l.rotation}deg)`;
    };
    put();
    return s.onDraw(put);
  }, [s, shown]);
  if (!shown) return null;
  const { rotation } = layer;
  return (
    <>
      {guides && <Lines s={s} guides={guides} />}
      <div
        ref={box}
        data-frame
        data-own
        className="pointer-events-none absolute top-0 left-0 outline-1 outline-selection"
      >
        <span
          data-turn
          onPointerDown={(e) => {
            if (e.button) return;
            turnBy(s, layer, e, at);
          }}
          className="pointer-events-auto absolute left-1/2 size-3 -translate-x-1/2 cursor-grab rounded-full border border-selection bg-white after:absolute after:-inset-2.5"
          style={{ bottom: -TURN }}
        />
        {PULLS.map((p) => (
          <span
            key={p.join()}
            data-pull={p.join()}
            onPointerDown={(e) => {
              if (e.button) return;
              pull(s, layer, p, e, at);
            }}
            className="pointer-events-auto absolute size-2.5 -translate-1/2 rounded-[2px] border border-selection bg-white after:absolute after:-inset-2"
            style={{
              left: `${(p[0] + 1) * 50}%`,
              top: `${(p[1] + 1) * 50}%`,
              cursor: cursorOf(p, rotation),
            }}
          />
        ))}
      </div>
    </>
  );
}

function Lines({ s, guides }: { s: Session; guides: Guides }) {
  const { x, y } = s.camera.toWindow({ x: guides.x ?? 0, y: guides.y ?? 0 });
  return (
    <>
      {guides.x !== undefined && (
        <span className="absolute inset-y-0 w-px bg-selection" style={{ left: x }} />
      )}
      {guides.y !== undefined && (
        <span className="absolute inset-x-0 h-px bg-selection" style={{ top: y }} />
      )}
    </>
  );
}
