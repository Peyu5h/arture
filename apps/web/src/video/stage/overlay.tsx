import { Button, cn } from "@arture/ui";
import { type ClipOf, type Footage, isFootage, type VisualClip } from "@arture/video";
import { layersAt } from "@arture/video/media";
import { useRef, useState, useSyncExternalStore } from "react";
import type { Box } from "@/editor/geometry";
import { choose, cropInto, typeInto } from "../choose";
import type { Ctx } from "../commands";
import type { Tool } from "../session";
import { StageCaption } from "../stage-caption";
import { drag } from "../timeline/drag";
import { usePlaying } from "../use-session";
import { Bar } from "./bar";
import { Cropping } from "./crop";
import { boundsOf, covers, type Fit, inside, type Spot, spotOf } from "./geometry";
import { type Area, Handles } from "./handles";
import { Masking } from "./masking";
import { StageMenu } from "./menu";
import { type Board, carry, type Guides, nudge, settle } from "./press";
import { Typing } from "./typing";

const TWICE = 400;
const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

// everything on the picture that can be pressed: what is chosen, its handles and its words
export function Overlay({
  ctx,
  fit,
  space,
  onImport,
  onMore,
}: {
  ctx: Ctx;
  fit: Fit;
  // room around the frame, and the padding around that
  space: { w: number; h: number; pad: number };
  onImport: () => void;
  onMore: () => void;
}) {
  const { session } = ctx;
  const [guides, setGuides] = useState<Guides | null>(null);
  const [marquee, setMarquee] = useState<Box | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const surface = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const last = useRef({ at: 0, x: 0, y: 0 });
  const cut = session.cut();
  const { tl, player } = session;
  const { playing } = usePlaying(session);
  const layers = () => layersAt(cut, Math.min(player.frame, player.end - 1)).map((l) => l.clip);
  // renders again only when other clips are on show or one that moves is looked at frame by frame
  useSyncExternalStore(player.onFrame, () => {
    const now = layers();
    const moving = !playing && now.some((c) => c.keys);
    return [...now.map((c) => c.id), moving ? player.frame : ""].join(" ");
  });
  const shown = layers();
  const spots = new Map(shown.map((c) => [c.id, spotOf(session, c, fit)]));
  const spot = (c: VisualClip) => spots.get(c.id)!;
  // an outline cannot keep up with a clip that moves while it plays
  const chosen = shown.filter((c) => tl.selected.includes(c.id) && !(playing && c.keys));
  const only = chosen.length === 1 && tl.selected.length === 1 ? chosen[0]! : null;
  const words = only?.type === "text" ? only : null;
  const lost = shown.find((c) => "asset" in c && session.missing.has(c.asset));
  const hover = shown.find((c) => c.id === over && !chosen.includes(c));

  const board = (): Board => {
    const { left, top } = frame.current!.getBoundingClientRect();
    return { session, fit, left, top, guides: setGuides };
  };
  // what lies under a point, front to back
  const under = (e: { clientX: number; clientY: number }) => {
    const { left, top } = frame.current!.getBoundingClientRect();
    return shown.filter((c) => inside(spot(c), e.clientX - left, e.clientY - top)).reverse();
  };

  // one press after another in the same place
  const twice = (e: React.PointerEvent) => {
    const now = { at: e.timeStamp, x: e.clientX, y: e.clientY };
    const was = last.current;
    last.current = now;
    const near = Math.hypot(now.x - was.x, now.y - was.y) < 24;
    if (!near || now.at - was.at > TWICE) return false;
    last.current = { at: 0, x: 0, y: 0 };
    return true;
  };

  const select = (e: React.PointerEvent) => {
    const { left, top } = frame.current!.getBoundingClientRect();
    const [x0, y0] = [e.clientX - left, e.clientY - top];
    const kept = e.shiftKey || e.metaKey || e.ctrlKey ? tl.selected : [];
    tl.select(kept);
    drag(e, {
      move(ev) {
        const [x1, y1] = [ev.clientX - left, ev.clientY - top];
        const box = { x: Math.min(x0, x1), y: Math.min(y0, y1), w: 0, h: 0 };
        Object.assign(box, { w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) });
        setMarquee(box);
        const met = shown.filter((c) => {
          const b = boundsOf(spot(c));
          return (
            b.x < box.x + box.w && b.x + b.w > box.x && b.y < box.y + box.h && b.y + b.h > box.y
          );
        });
        tl.select([...new Set([...kept, ...met.map((c) => c.id)])]);
      },
      end: () => setMarquee(null),
    });
  };

  const press = (e: React.PointerEvent) => {
    if (e.button) return;
    settle(session);
    surface.current!.focus({ preventScroll: true });
    const at = under(e);
    const front = at[0];
    if (!front) return select(e);
    if (e.shiftKey || e.metaKey || e.ctrlKey) return choose(session, front.id, true);
    player.pause();
    const again = twice(e);
    // what is chosen but hidden under something else is still the one that is meant
    const held = at.find((c) => tl.selected.includes(c.id));
    const meant = held && (held === front || covers(spot(front), spot(held))) ? held : front;
    if (again) {
      // the browser would take the focus back to what was pressed
      e.preventDefault();
      if (meant.type === "text") return typeInto(session, meant.id);
      if (isFootage(meant)) return cropInto(session, meant.id);
    }
    const first = !tl.selected.includes(meant.id);
    if (first) choose(session, meant.id);
    const all = shown.filter((c) => tl.selected.includes(c.id));
    const rest = shown.filter((c) => !all.includes(c)).map(spot);
    carry(e, board(), all, rest, () => {
      if (first) return;
      // pressed again: the next one hidden below, then back to the front
      const hidden = at.slice(at.indexOf(meant) + 1).find((c) => covers(spot(meant), spot(c)));
      choose(session, (hidden ?? (meant === front ? meant : front)).id);
    });
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.target !== surface.current) return;
    const by = ARROWS[e.key];
    if (by && chosen.length && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      const far = e.shiftKey ? 10 : 1;
      return nudge(session, chosen, by[0] * far, by[1] * far);
    }
    const letter = [...e.key].length === 1 && e.key !== " ";
    if (!words || e.metaKey || e.ctrlKey || e.altKey || !(letter || e.key === "Enter")) return;
    // the letter itself then lands in the field that opens
    if (e.key === "Enter") e.preventDefault();
    e.stopPropagation();
    typeInto(session, words.id);
  };

  const area: Area = {
    left: (fit.w - space.w) / 2 - space.pad,
    top: (fit.h - space.h) / 2 - space.pad,
    right: (fit.w + space.w) / 2 + space.pad,
    bottom: (fit.h + space.h) / 2 + space.pad,
  };
  const typing = words && session.tool?.id === words.id ? words : null;
  const worked = (name: Tool["name"]) => {
    const { tool } = session;
    const c = tool?.name === name ? tl.store.clip(tool.id) : undefined;
    return isFootage(c) && spots.has(c.id) ? c : null;
  };
  const crop = worked("crop");
  const mask = worked("mask");
  const done = () => {
    session.use(null);
    surface.current?.focus({ preventScroll: true });
  };
  const line = "pointer-events-none absolute bg-selection";
  return (
    <StageMenu ctx={ctx} under={under}>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for forms */}
      <div
        ref={surface}
        role="group"
        aria-label="Picture"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: arrows, enter and typing work on what is chosen here
        tabIndex={0}
        data-stage
        className={cn(
          "absolute inset-0 grid touch-none place-items-center outline-none focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
          over && "cursor-move",
        )}
        onPointerDown={press}
        onPointerMove={(e) => {
          if (!e.buttons && e.pointerType === "mouse") setOver(under(e)[0]?.id ?? null);
        }}
        onPointerLeave={() => setOver(null)}
        onKeyDown={onKey}
        onKeyUp={() => settle(session)}
      >
        <div
          ref={frame}
          className="pointer-events-none relative"
          style={{ width: fit.w, height: fit.h }}
        >
          {hover && !playing && !session.gesture && <Outline spot={spot(hover)} faint />}
          {!crop && chosen.map((c) => <Outline key={c.id} spot={spot(c)} />)}
          <StageCaption session={session} fit={fit} onGuides={setGuides} />
          {typing && (
            <Typing key={typing.id} session={session} clip={typing} fit={fit} onDone={done} />
          )}
          {crop && (
            <Cropping
              key={crop.id}
              session={session}
              clip={crop}
              spot={spots.get(crop.id)!}
              floor={area.bottom}
              onDone={done}
            />
          )}
          {mask?.mask && (
            <Masking
              key={mask.id}
              session={session}
              clip={mask}
              mask={(shown.find((c) => c.id === mask.id) as Footage).mask ?? mask.mask}
              spot={spots.get(mask.id)!}
              floor={area.bottom}
              onDone={done}
            />
          )}
          {only && !crop && !mask && !playing && (
            <Handles clip={only} spot={spot(only)} area={area} board={board} />
          )}
          {only && !crop && !mask && !playing && !guides && !lost && (
            <Bar
              session={session}
              clip={only}
              box={boundsOf(spot(only))}
              area={area}
              onMore={onMore}
            />
          )}
          {guides?.x !== undefined && (
            <span className={cn(line, "inset-y-0 w-px")} style={{ left: guides.x }} />
          )}
          {guides?.y !== undefined && (
            <span className={cn(line, "inset-x-0 h-px")} style={{ top: guides.y }} />
          )}
          {marquee && (
            <span
              className="pointer-events-none absolute border border-selection bg-selection/10"
              style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }}
            />
          )}
          {lost && (
            <div
              role="alert"
              className="pointer-events-auto absolute inset-0 grid place-items-center bg-black/70 text-center text-sm text-white"
            >
              <div className="px-6">
                <p>{cut.assets[(lost as ClipOf<"video">).asset]?.name} is not on this device</p>
                <p className="mt-1 text-white/70 text-xs">
                  Import the same file again to bring it back.
                </p>
                <Button
                  className="mt-3"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={onImport}
                >
                  Find the file
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </StageMenu>
  );
}

const Outline = ({ spot: s, faint }: { spot: Spot; faint?: boolean }) => (
  <span
    className={cn("absolute outline-1 outline-selection", faint && "opacity-60")}
    style={{
      left: s.x - s.w / 2,
      top: s.y - s.h / 2,
      width: s.w,
      height: s.h,
      rotate: `${s.turn}deg`,
    }}
  />
);
