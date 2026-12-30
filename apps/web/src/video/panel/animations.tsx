import { Button, NumberField, SegmentedControl, toast } from "@arture/ui";
import { type Clip, isVisual, type VisualClip } from "@arture/video";
import {
  LEAVING,
  LOOPS,
  type LoopStyle,
  MOTION_GROUPS,
  MOTIONS,
  type MotionStyle,
  SPOKEN,
} from "@arture/video/library";
import type { Picture } from "@arture/video/media";
import { Clock } from "lucide-react";
import { useMemo, useState } from "react";
import { type End, most, setLoop, setMotion } from "../motions";
import type { Session } from "../session";
import { nameOf } from "../timeline/clip";
import { useMeant, usePicture } from "./meant";
import { moving } from "./moving";
import { Shelf } from "./shelf";
import { Tile } from "./tile";

const WHEN = [
  { value: "enter", label: "In" },
  { value: "exit", label: "Out" },
  { value: "loop", label: "All along" },
] as const;
type When = (typeof WHEN)[number]["value"];
type Style = MotionStyle | LoopStyle;

export function AnimationsPanel({ session }: { session: Session }) {
  const [when, setWhen] = useState<When>("enter");
  const clips = useMeant(session, isVisual);
  const clip = clips[0];
  const { store } = session.tl;
  const { fps } = store.project;
  const text = clip?.type === "text";
  const picture = usePicture(session, clip);
  const now = clip?.[when];
  const items = useMemo<readonly Style[]>(() => {
    if (when === "loop") return LOOPS;
    const fit = MOTIONS.filter((m) => text || !SPOKEN.has(m.type));
    if (when === "enter") return fit;
    return fit.map((m) => ({ ...m, name: LEAVING[m.id] ?? m.name }));
  }, [when, text]);

  const change = (on: readonly VisualClip[], s: Style, seconds = s.seconds) => {
    const dur = Math.max(1, Math.round(seconds * fps));
    if (s.group === "Loop") setLoop(session, on, { type: s.type, dur });
    else setMotion(session, on, when as End, { type: s.type, dur, from: s.from });
  };
  const same = (s: Style) =>
    now?.type === s.type && (s.group === "Loop" || !("from" in now) || now.from === s.from);
  const use = (s: Style, on = clips) => {
    if (!on.length) {
      toast("Animations go on what is in the picture", {
        description: "Choose a clip, a title or a sticker first.",
      });
      return;
    }
    if (same(s) && on === clips) remove();
    else change(on, s);
    if (!session.tl.selected.length) session.tl.select(on.map((c) => c.id));
  };
  const remove = () =>
    when === "loop" ? setLoop(session, clips, null) : setMotion(session, clips, when, null);
  const style = items.find(same);
  return (
    <Shelf
      key={when}
      what="animations"
      items={items}
      groups={when === "loop" ? ["Loop"] : MOTION_GROUPS}
      empty="Try how it should feel: soft, playful, a sign."
      top={
        <>
          <SegmentedControl
            label="When it moves"
            items={WHEN}
            value={when}
            onChange={setWhen}
            className="w-full [&>*]:flex-1"
          />
          <div className="flex h-7 items-center gap-2 text-fg-muted text-xs">
            <p className="min-w-0 flex-1 truncate">
              {!clip ? (
                "Choose something to move."
              ) : (
                <>
                  On <span className="text-fg">{called(session, clips)}</span>
                </>
              )}
            </p>
            {clip && now && (
              <>
                <NumberField
                  label="Animation length, in seconds"
                  glyph={<Clock size={12} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
                  value={now.dur / fps}
                  step={0.1}
                  min={1 / fps}
                  max={(when === "loop" ? 60 * fps : most(clip, when)) / fps}
                  className="w-20"
                  onCommit={(s) => {
                    const dur = Math.max(1, Math.round(s * fps));
                    if (when !== "loop") setMotion(session, clips, when, { dur });
                    else if (clip.loop) setLoop(session, clips, { ...clip.loop, dur });
                  }}
                />
                <Button onClick={remove}>Remove</Button>
              </>
            )}
          </div>
        </>
      }
    >
      {(s) => (
        <MotionTile
          style={s}
          when={when}
          picture={text ? null : picture}
          pressed={!!clip && s === style}
          onAdd={() => use(s)}
          onClip={(c) => isVisual(c) && use(s, [c])}
        />
      )}
    </Shelf>
  );
}

function called(session: Session, clips: readonly Clip[]) {
  const c = clips[0]!;
  if (clips.length > 1) return `${clips.length} clips`;
  return nameOf(c, "asset" in c ? session.tl.store.asset(c.asset) : undefined);
}

function MotionTile({
  style,
  when,
  picture,
  pressed,
  onAdd,
  onClip,
}: {
  style: Style;
  when: When;
  // words are shown where there is none
  picture: Picture | null;
  pressed: boolean;
  onAdd: () => void;
  onClip: (clip: Clip) => void;
}) {
  const { paint, seconds, rest } = useMemo(
    () => moving({ [when]: style }, style.seconds, picture),
    [style, when, picture],
  );
  return (
    <Tile
      name={style.name}
      about={style.about}
      paint={paint}
      seconds={seconds}
      rest={rest}
      pressed={pressed}
      thing={() => ({ kind: "visual", dur: 1, drop: onAdd, onClip, fits: isVisual })}
      onAdd={onAdd}
    />
  );
}
