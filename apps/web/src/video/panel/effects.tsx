import { toast } from "@arture/ui";
import { type Clip, type Footage, isFootage, MOST_EFFECTS, sourceAt } from "@arture/video";
import { EFFECT_KINDS, EFFECTS, type EffectStyle } from "@arture/video/library";
import { drawEffect, loadEffects, type Picture } from "@arture/video/media";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { chosen } from "../actions";
import type { Session } from "../session";
import { nameOf } from "../timeline/clip";
import { useSession } from "../use-session";
import { Shelf } from "./shelf";
import { type Paint, TILE, Tile } from "./tile";

const LOOP = 3;

export function EffectsPanel({ session }: { session: Session }) {
  useSession(session);
  // with nothing chosen, what is in front at the playhead is meant
  const id = useSyncExternalStore(
    session.player.onFrame,
    () => meant(session)[0]?.id,
    () => undefined,
  );
  const clips = meant(session);
  const clip = session.tl.store.clip(id ?? "");
  const now = (isFootage(clip) && clip.effects) || [];
  const picture = usePicture(session, isFootage(clip) ? clip : undefined);
  const has = (e: EffectStyle) => now.some((x) => x.type === e.id);

  const use = (e: EffectStyle, on: readonly Footage[] = clips) => {
    if (!on.length) {
      toast("Effects go on a video or a picture", {
        description: "Add one from Media, or choose one on the timeline.",
      });
      return;
    }
    const off = has(e) && on === clips;
    if (!off && on.some((c) => (c.effects?.length ?? 0) >= MOST_EFFECTS)) {
      toast(`A clip takes ${MOST_EFFECTS} effects`, { description: "Take one off first." });
      return;
    }
    session.apply(
      off ? "Remove effect" : "Effect",
      on.map((c) => {
        const rest = (c.effects ?? []).filter((x) => x.type !== e.id);
        const effects = off ? rest : [...rest, { type: e.id, amount: 50 }];
        return { op: "update", id: c.id, props: { effects: effects.length ? effects : null } };
      }),
    );
    if (!session.tl.selected.length) session.tl.select(on.map((c) => c.id));
  };
  return (
    <Shelf
      what="effects"
      items={EFFECTS}
      groups={EFFECT_KINDS}
      empty="Try a feeling or a thing: retro, dream, dots."
      top={
        <p className="truncate text-fg-muted text-xs">
          {!isFootage(clip) ? (
            "They go on a video or a picture."
          ) : (
            <>
              On{" "}
              <span className="text-fg">
                {clips.length > 1
                  ? `${clips.length} clips`
                  : nameOf(clip, session.tl.store.asset(clip.asset))}
              </span>
            </>
          )}
        </p>
      }
    >
      {(e) => (
        <EffectTile
          style={e}
          picture={picture}
          pressed={has(e)}
          onAdd={() => use(e)}
          onClip={(c) => isFootage(c) && use(e, [c])}
        />
      )}
    </Shelf>
  );
}

function meant(session: Session): Footage[] {
  const picked = chosen({ session }).filter(isFootage);
  if (picked.length) return picked;
  const { tl, player } = session;
  const f = player.frame;
  const front = tl.store
    .tracks("visual")
    .flatMap((t) => tl.store.clips(t.id).filter((c) => c.start <= f && f < c.start + c.dur))
    .filter(isFootage)
    .at(-1);
  return front ? [front] : [];
}

function EffectTile({
  style,
  picture,
  pressed,
  onAdd,
  onClip,
}: {
  style: EffectStyle;
  picture: Picture;
  pressed: boolean;
  onAdd: () => void;
  onClip: (clip: Clip) => void;
}) {
  const paint = useMemo<Paint>(
    () => (ctx, at) => drawEffect(ctx, picture, { type: style.id, amount: 60 }, at * LOOP),
    [style, picture],
  );
  return (
    <Tile
      name={style.name}
      about={style.about}
      paint={paint}
      seconds={LOOP}
      // a moment when each of them has something to show
      rest={0.04}
      load={loadEffects}
      pressed={pressed}
      thing={() => ({ kind: "visual", dur: 1, drop: onAdd, onClip })}
      onAdd={onAdd}
    />
  );
}

// the clip they go on, or a plain picture when there is none
function usePicture({ thumbs, tl }: Session, clip: Footage | undefined): Picture {
  const [, ready] = useState(0);
  useEffect(() => thumbs.onReady(() => ready((n) => n + 1)), [thumbs]);
  const at = clip?.type === "video" ? sourceAt(clip, clip.start + clip.dur / 2) : 0;
  const own =
    clip &&
    (clip.type === "video"
      ? thumbs.video(clip.asset, at / tl.store.project.fps, 0.5)
      : thumbs.image(clip.asset));
  return own || plain();
}

let drawn: OffscreenCanvas | undefined;
function plain() {
  if (drawn) return drawn;
  drawn = new OffscreenCanvas(TILE.w, TILE.h);
  const ctx = drawn.getContext("2d")!;
  const { w, h } = TILE;
  const land = (ink: string, points: readonly (readonly [number, number])[]) => {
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
  land("#7f929e", [
    [0, 0.62],
    [0.3, 0.36],
    [0.52, 0.6],
    [0.74, 0.44],
    [1, 0.66],
  ]);
  land("#4b5f63", [
    [0, 0.78],
    [0.36, 0.62],
    [0.7, 0.8],
    [1, 0.7],
  ]);
  return drawn;
}
