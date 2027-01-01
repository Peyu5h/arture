import { cn } from "@arture/ui";
import { type Cut, NEW_TRACK } from "@arture/video";
import {
  Captions,
  CaseSensitive,
  Eye,
  EyeOff,
  Film,
  Lock,
  LockOpen,
  Music,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Session } from "../session";
import { ClipBox, nameOf } from "./clip";
import { CutHandle } from "./cut";
import { KeyMarks } from "./keys";
import { HEAD, type TimelineView, type ViewState } from "./view";

type Row = Cut["tracks"][number];
const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const btn =
  "grid size-6 place-items-center rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active";

// words and shapes need less room than pictures
export const heightOf = (t: Row) => {
  if (t.kind === "audio") return 44;
  if (t.kind === "caption") return 28;
  return t.clips.length && t.clips.every((c) => c.type === "text" || c.type === "shape") ? 28 : 60;
};

export function TrackRow({
  track,
  name,
  cut,
  session,
  view,
  state,
  theme,
}: {
  track: Row;
  name: string;
  cut: Cut;
  session: Session;
  view: TimelineView;
  state: ViewState;
  theme: string | undefined;
}) {
  const height = heightOf(track);
  const words = height === 28 ? CaseSensitive : Film;
  const Kind = track.kind === "audio" ? Music : track.kind === "caption" ? Captions : words;
  const fresh = track.id === NEW_TRACK;
  const sound = track.clips.some((c) => "asset" in c && cut.assets[c.asset]?.sound);
  const { gesture, tl } = session;
  const set = (label: string, props: { muted?: boolean; hidden?: boolean; locked?: boolean }) =>
    session.apply(label, [{ op: "track", id: track.id, props }]);
  const lock = (locked: boolean) => {
    set(locked ? "Lock" : "Unlock", { locked });
    tl.select(tl.selected);
  };
  const ghost = gesture?.ghost?.trackId === track.id ? gesture.ghost : null;
  const insert = gesture?.insert?.trackId === track.id ? gesture.insert.at : null;

  return (
    <div data-track={track.id} data-kind={track.kind} className="flex py-[3px]">
      <div
        className="sticky left-0 z-20 flex shrink-0 items-center gap-0.5 border-border border-r bg-surface pl-2.5"
        // covers the gap to the next row, so clips do not show through it
        style={{ width: HEAD, height: height + 6, marginBlock: -3 }}
      >
        {/* what kind of track it is, and the way to lock it */}
        <button
          type="button"
          aria-label={`Lock ${name}`}
          aria-pressed={!!track.locked}
          title={track.locked ? "Unlock" : "Lock"}
          disabled={fresh}
          onClick={() => lock(!track.locked)}
          className={cn(btn, "group/kind -ml-1 mr-auto")}
        >
          {track.locked ? (
            <Lock {...ic} />
          ) : (
            <>
              <Kind {...ic} className="text-fg-subtle group-hover/kind:hidden" />
              <LockOpen {...ic} className="hidden group-hover/kind:block" />
            </>
          )}
        </button>
        {!fresh && track.kind !== "audio" && (
          <button
            type="button"
            aria-label={`Hide ${name}`}
            aria-pressed={track.hidden}
            title={track.hidden ? "Show" : "Hide"}
            onClick={() => set("Hide", { hidden: !track.hidden })}
            className={btn}
          >
            {track.hidden ? <EyeOff {...ic} /> : <Eye {...ic} />}
          </button>
        )}
        {!fresh && (track.kind === "audio" || sound) && (
          <button
            type="button"
            aria-label={`Mute ${name}`}
            aria-pressed={track.muted}
            title={track.muted ? "Unmute" : "Mute"}
            onClick={() => set("Mute", { muted: !track.muted })}
            className={btn}
          >
            {track.muted ? <VolumeX {...ic} /> : <Volume2 {...ic} />}
          </button>
        )}
      </div>
      <div
        className={cn(
          "group/lane relative min-w-0 flex-1 rounded-r-[5px] bg-a-3",
          fresh && "outline-1 outline-border-control outline-dashed -outline-offset-1",
          (track.hidden || (track.kind === "audio" && track.muted)) && "opacity-45",
          track.locked && "pointer-events-none opacity-60",
        )}
        style={{ height }}
      >
        {track.clips.map((c) => (
          <ClipBox
            key={c.id}
            clip={c}
            asset={"asset" in c ? cut.assets[c.asset] : undefined}
            session={session}
            view={view}
            scale={state.scale}
            height={height}
            from={state.from}
            to={state.to}
            selected={tl.selected.includes(c.id)}
            floating={!!gesture?.clips?.has(c.id) && !!gesture.insert}
            missing={"asset" in c && session.missing.has(c.asset)}
            theme={theme}
          />
        ))}
        {track.kind === "visual" &&
          track.clips.map((c) => <CutHandle key={c.id} clip={c} session={session} state={state} />)}
        {track.clips.map(
          (c) =>
            c.keys && (
              <KeyMarks
                key={c.id}
                clip={c}
                name={nameOf(c, "asset" in c ? cut.assets[c.asset] : undefined)}
                session={session}
                view={view}
                state={state}
                height={height}
              />
            ),
        )}
        {ghost && (
          <span
            className="pointer-events-none absolute inset-y-0 rounded-[5px] border border-selection border-dashed bg-selection/15"
            style={{ left: ghost.start * state.scale, width: ghost.dur * state.scale }}
          />
        )}
        {insert !== null && (
          <span
            className="pointer-events-none absolute -inset-y-[3px] z-20 w-0.5 -translate-x-1/2 bg-selection"
            style={{ left: insert * state.scale }}
          />
        )}
      </div>
    </div>
  );
}
