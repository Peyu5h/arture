import { toast } from "@arture/ui";
import { type Clip, type Footage, isFootage, MOST_EFFECTS } from "@arture/video";
import { EFFECT_KINDS, EFFECTS, type EffectStyle } from "@arture/video/library";
import { canShade, drawEffect, loadEffects, type Picture } from "@arture/video/media";
import { useMemo } from "react";
import type { Session } from "../session";
import { nameOf } from "../timeline/clip";
import { useMeant, usePicture } from "./meant";
import { Shelf } from "./shelf";
import { type Paint, Tile } from "./tile";

const LOOP = 3;

export function EffectsPanel({ session }: { session: Session }) {
  const clips = useMeant(session, isFootage);
  const clip = clips[0];
  const now = clip?.effects ?? [];
  const picture = usePicture(session, clip);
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
          {!canShade() ? (
            "Turn on graphics acceleration to see these."
          ) : !clip ? (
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
      thing={() => ({ kind: "visual", dur: 1, drop: onAdd, onClip, fits: isFootage })}
      onAdd={onAdd}
    />
  );
}
