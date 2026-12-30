import { Button, NumberField, toast } from "@arture/ui";
import { type Clip, clock, shaded, sourceAt, type Transition } from "@arture/video";
import {
  CUT_GROUPS,
  type CutStyle,
  cutsOf,
  TRANSITIONS,
  writeTransition,
} from "@arture/video/library";
import { loadEffects, transit } from "@arture/video/media";
import { Clock } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { cutNear } from "../actions";
import type { Session } from "../session";
import { cutOf, setTransition } from "../transitions";
import { useSession } from "../use-session";
import { Shelf } from "./shelf";
import { type Paint, TILE, Tile } from "./tile";

type Pictures = [Draw, Draw];
type Draw = (ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) => void;

export function TransitionsPanel({ session }: { session: Session }) {
  useSession(session);
  const { fps } = session.tl.store.project;
  // the cut that is meant moves with the playhead
  const id = useSyncExternalStore(
    session.player.onFrame,
    () => cutNear({ session })?.id,
    () => undefined,
  );
  const clip = id ? session.tl.store.clip(id) : undefined;
  const cut = clip && cutOf(session, clip);
  const now = clip && "transition" in clip && cut?.join ? clip.transition : undefined;
  const cuts = cutsOf(session.tl);
  const pictures = usePictures(session, clip, cut?.before);

  const make = (t: CutStyle, most: number): Transition => ({
    type: t.type,
    dur: Math.min(most, now?.dur ?? Math.round(t.seconds * fps)),
    ...(t.from && { from: t.from }),
  });
  const use = (t: CutStyle, on = clip) => {
    const to = on && cutOf(session, on);
    if (!to) {
      toast("There is no cut yet", {
        description: "Put two clips side by side, or split one, and choose again.",
      });
      return;
    }
    setTransition(session, on, make(t, to.most));
  };
  const same = (t: CutStyle) => !!now && t.type === now.type && t.from === now.from;
  return (
    <Shelf
      what="transitions"
      items={TRANSITIONS}
      groups={CUT_GROUPS}
      empty="Try how it should feel: soft, fast, light."
      top={
        clip && cut ? (
          <div className="space-y-2 text-xs">
            <div className="flex h-7 items-center justify-between gap-2">
              <p className="min-w-0 truncate text-fg-muted">
                On the cut at{" "}
                <span className="text-fg tabular-nums">{clock(clip.start / fps)}</span>
              </p>
              {now && (
                <NumberField
                  label="Transition length, in seconds"
                  glyph={<Clock size={12} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
                  value={(cut.join?.dur ?? now.dur) / fps}
                  step={0.1}
                  min={1 / fps}
                  max={cut.most / fps}
                  className="w-20"
                  onCommit={(s) =>
                    setTransition(session, clip, { ...now, dur: Math.max(1, Math.round(s * fps)) })
                  }
                />
              )}
            </div>
            {now && (
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => setTransition(session, clip, null)}>Remove</Button>
                <Button
                  disabled={cuts.length < 2}
                  onClick={() => session.apply("Transitions", writeTransition(cuts, now))}
                >
                  Use on all {cuts.length > 1 && cuts.length} cuts
                </Button>
              </div>
            )}
          </div>
        ) : (
          <p className="text-fg-muted text-xs">
            They go where two clips touch. Put clips side by side, or split one.
          </p>
        )
      }
    >
      {(t) => (
        <CutTile
          style={t}
          pictures={pictures}
          pressed={same(t)}
          onAdd={() => use(t)}
          onCut={(on) => use(t, on)}
        />
      )}
    </Shelf>
  );
}

function CutTile({
  style: t,
  pictures,
  pressed,
  onAdd,
  onCut,
}: {
  style: CutStyle;
  pictures: Pictures;
  pressed: boolean;
  onAdd: () => void;
  onCut: (clip: Clip) => void;
}) {
  const paint = useMemo<Paint>(() => {
    // a breath on either side of it, so the loop can be read
    const [before, whole] = [0.35, t.seconds + 1.1];
    return (ctx, at) => {
      const p = (at * whole - before) / t.seconds;
      if (p <= 0) return pictures[0](ctx);
      if (p >= 1) return pictures[1](ctx);
      transit(ctx, { type: t.type, side: t.from }, p, TILE, ...pictures);
    };
  }, [t, pictures]);
  const whole = t.seconds + 1.1;
  return (
    <Tile
      name={t.name}
      about={t.about}
      paint={paint}
      seconds={whole}
      rest={(0.35 + t.seconds * 0.45) / whole}
      pressed={pressed}
      {...(shaded(t.type) && { load: loadEffects })}
      thing={() => ({ kind: "visual", dur: 1, drop: onAdd, onCut })}
      onAdd={onAdd}
    />
  );
}

// the last picture before the cut and the first after it, or two plain ones when there is none
function usePictures(session: Session, into: Clip | undefined, out: Clip | undefined): Pictures {
  const [, ready] = useState(0);
  useEffect(() => session.thumbs.onReady(() => ready((n) => n + 1)), [session]);
  const { fps } = session.tl.store.project;
  const thumb = (c: Clip | undefined, last: boolean) => {
    if (c?.type === "image") return session.thumbs.image(c.asset);
    if (c?.type !== "video") return null;
    const at = sourceAt(c, last ? c.start + c.dur - 1 : c.start);
    return session.thumbs.video(c.asset, Math.max(0, at) / fps, 0.5);
  };
  const a = thumb(out, true);
  const b = thumb(into, false);
  return useMemo(() => (a && b ? [photo(a), photo(b)] : PLAIN), [a, b]);
}

const photo =
  (pic: CanvasImageSource & { width: number; height: number }): Draw =>
  (ctx) => {
    const k = Math.max(TILE.w / pic.width, TILE.h / pic.height);
    const [w, h] = [pic.width * k, pic.height * k];
    ctx.drawImage(pic, (TILE.w - w) / 2, (TILE.h - h) / 2, w, h);
  };

// day and night: a light picture with something dark in it, and the other way round
const scene =
  (paper: string, ink: string, x: number, hill: number): Draw =>
  (ctx) => {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, TILE.w, TILE.h);
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(TILE.w * x, TILE.h * 0.4, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, TILE.h);
    ctx.lineTo(0, TILE.h * 0.78);
    ctx.lineTo(TILE.w * hill, TILE.h * 0.56);
    ctx.lineTo(TILE.w, TILE.h * 0.84);
    ctx.lineTo(TILE.w, TILE.h);
    ctx.fill();
  };
const PLAIN: Pictures = [
  scene("#dcd9d2", "#8d8a83", 0.3, 0.62),
  scene("#2b3038", "#79828f", 0.7, 0.36),
];
