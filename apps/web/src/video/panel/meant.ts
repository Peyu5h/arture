import { type Clip, endOf, type Footage, isFootage, sourceAt } from "@arture/video";
import type { Picture } from "@arture/video/media";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { chosen } from "../actions";
import type { Session } from "../session";
import { useSession } from "../use-session";
import { TILE } from "./tile";

type Is<T extends Clip> = (c: Clip) => c is T;

// what a panel's things go on: what is chosen, or else what is in front at the playhead
function meant<T extends Clip>(session: Session, is: Is<T>): T[] {
  const picked = chosen({ session }).filter(is);
  if (picked.length) return picked;
  const { tl, player } = session;
  // at the very end the last picture is still up
  const f = Math.min(player.frame, tl.store.end - 1);
  const front = tl.store
    .tracks("visual")
    .flatMap((t) => tl.store.clips(t.id).filter((c) => c.start <= f && f < endOf(c)))
    .filter(is)
    .at(-1);
  return front ? [front] : [];
}
export function useMeant<T extends Clip>(session: Session, is: Is<T>) {
  useSession(session);
  useSyncExternalStore(
    session.player.onFrame,
    () => meant(session, is)[0]?.id,
    () => undefined,
  );
  return meant(session, is);
}

// a small picture of a clip, or a plain one when it has none
export function usePicture({ thumbs, tl }: Session, clip: Clip | undefined): Picture {
  const [, ready] = useState(0);
  useEffect(() => thumbs.onReady(() => ready((n) => n + 1)), [thumbs]);
  const { fps } = tl.store.project;
  const own = isFootage(clip) && pictureOf(clip);
  function pictureOf(c: Footage) {
    if (c.type === "image") return thumbs.image(c.asset);
    const at = sourceAt(c, c.start + c.dur / 2);
    return thumbs.video(c.asset, at / fps, 0.5);
  }
  return useMemo(() => own || plain(), [own]);
}

let drawn: OffscreenCanvas | undefined;
function plain() {
  if (drawn) return drawn;
  const { w, h } = TILE;
  drawn = new OffscreenCanvas(w, h);
  const ctx = drawn.getContext("2d")!;
  const land = (ink: string, ...points: [number, number][]) => {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (const [x, y] of points) ctx.lineTo(x * w, y * h);
    ctx.lineTo(w, h);
    ctx.fill();
  };
  ctx.fillStyle = "#b9c4cc";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f3e3c3";
  ctx.beginPath();
  ctx.arc(w * 0.66, h * 0.34, 20, 0, Math.PI * 2);
  ctx.fill();
  land("#7f929e", [0, 0.62], [0.3, 0.36], [0.52, 0.6], [0.74, 0.44], [1, 0.66]);
  land("#4b5f63", [0, 0.78], [0.36, 0.62], [0.7, 0.8], [1, 0.7]);
  return drawn;
}
