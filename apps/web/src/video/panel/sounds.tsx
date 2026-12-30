import { cn, SegmentedControl, toast } from "@arture/ui";
import { clock } from "@arture/video";
import {
  EFFECT_GROUPS,
  isMusic,
  MUSIC_GROUPS,
  SOUNDS,
  type Sound,
  soundAsset,
  writeSound,
} from "@arture/video/library";
import { Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Drop } from "../add-media";
import { urlOf } from "../media-store";
import type { Session } from "../session";
import { draggable } from "./carry";
import { shownUntil } from "./music";
import { put } from "./put";
import { Shelf } from "./shelf";
import { VoicePanel } from "./voice";

const ic = { size: 12, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const KINDS = [
  { value: "music", label: "Music", items: SOUNDS.filter(isMusic), groups: MUSIC_GROUPS },
  {
    value: "effects",
    label: "Effects",
    items: SOUNDS.filter((s) => !isMusic(s)),
    groups: EFFECT_GROUPS,
  },
] as const;
const HINTS = {
  music: "Try a mood or an instrument: calm, beat, piano.",
  effects: "Try what happens: click, rise, bell.",
};

type Kind = (typeof KINDS)[number]["value"];
const TABS = [
  ...KINDS.map(({ value, label }) => ({ value, label })),
  { value: "voice", label: "Voice" },
] as const;

export function SoundsPanel({ session }: { session: Session }) {
  const [kind, setKind] = useState<Kind | "voice">("music");
  const [fill, setFill] = useState(true);
  const heard = usePreview(session);

  const add = (s: Sound, to?: Partial<Drop>) => {
    heard.stop();
    const { tl, player } = session;
    const ops = writeSound(tl, soundAsset(s), {
      start: to?.start ?? player.frame,
      insert: to?.insert,
      trackId: to?.trackId,
      newTrack: !!to?.newTrack,
      ...(fill && isMusic(s) && { until: shownUntil(session) }),
    });
    put(session, `Add ${s.name}`, ops);
  };
  return (
    <>
      <div className="shrink-0 px-3 pb-3">
        <SegmentedControl
          label="Kind"
          items={TABS}
          value={kind}
          onChange={(v) => {
            heard.stop();
            setKind(v);
          }}
          className="w-full [&>*]:flex-1"
        />
      </div>
      {kind === "voice" ? (
        <VoicePanel session={session} />
      ) : (
        <Shelf
          key={kind}
          what={kind}
          items={KINDS.find((k) => k.value === kind)!.items}
          groups={KINDS.find((k) => k.value === kind)!.groups}
          empty={HINTS[kind]}
          className="grid-cols-1 gap-y-0"
          top={
            kind === "music" && (
              <label className="flex h-7 items-center gap-2 text-fg-muted text-xs hover:text-fg">
                <input
                  type="checkbox"
                  checked={fill}
                  onChange={(e) => setFill(e.target.checked)}
                  className="size-3.5 accent-fg"
                />
                Fit to the length of the video
              </label>
            )
          }
        >
          {(s) => (
            <Row
              sound={s}
              fps={session.tl.store.project.fps}
              at={heard.id === s.id ? heard.at : null}
              onPlay={() => (heard.id === s.id ? heard.stop() : heard.play(s))}
              onAdd={(to) => add(s, to)}
            />
          )}
        </Shelf>
      )}
    </>
  );
}

// one sound at a time, never over the video itself
function usePreview(session: Session) {
  const [now, setNow] = useState<{ id: string; at: number } | null>(null);
  const player = useRef<HTMLAudioElement>(null);
  const stop = () => {
    player.current?.pause();
    player.current = null;
    setNow(null);
  };
  const quiet = useRef(stop);
  quiet.current = stop;
  useEffect(() => {
    const off = session.player.subscribe(() => {
      if (session.player.getState().playing) quiet.current();
    });
    return () => {
      off();
      player.current?.pause();
    };
  }, [session]);
  return {
    id: now?.id,
    at: now?.at ?? 0,
    stop,
    play(s: Sound) {
      stop();
      session.player.pause();
      const a = new Audio(urlOf(soundAsset(s).id));
      player.current = a;
      const mine = () => player.current === a;
      a.ontimeupdate = () => mine() && setNow({ id: s.id, at: a.currentTime / s.seconds });
      a.onended = () => mine() && stop();
      setNow({ id: s.id, at: 0 });
      a.play().catch(() => {
        if (!mine()) return;
        stop();
        toast(`${s.name} could not be played`);
      });
    },
  };
}

function Row({
  sound: s,
  fps,
  at,
  onPlay,
  onAdd,
}: {
  sound: Sound;
  fps: number;
  at: number | null;
  onPlay: () => void;
  onAdd: (to?: Partial<Drop>) => void;
}) {
  const plays = at !== null;
  const length =
    s.seconds < 10 ? `${Math.max(0.1, Math.round(s.seconds * 10) / 10)} s` : clock(s.seconds);
  return (
    <div
      className={cn(
        "-mx-1 flex h-12 items-center gap-1 rounded-sm px-1 hover:bg-surface-hover",
        plays && "bg-surface-hover",
      )}
    >
      <button
        type="button"
        aria-label={plays ? `Stop ${s.name}` : `Play ${s.name}`}
        onClick={onPlay}
        className="grid size-8 shrink-0 place-items-center rounded-sm border border-border-strong bg-surface text-fg outline-none hover:border-border-control hover:bg-surface-active focus-visible:outline-2 focus-visible:outline-ring"
      >
        {plays ? (
          <Square {...ic} className="fill-current" />
        ) : (
          <Play {...ic} className="fill-current" />
        )}
      </button>
      <button
        type="button"
        data-tile
        title={s.about}
        aria-label={`Add ${s.name}. ${s.about}`}
        onClick={() => onAdd()}
        {...draggable(() => ({
          kind: "audio",
          dur: Math.max(1, Math.floor(s.seconds * fps)),
          drop: onAdd,
        }))}
        className="flex h-full min-w-0 flex-1 flex-col justify-center gap-1 rounded-sm px-1.5 text-left outline-none focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
      >
        <span className="flex w-full items-baseline justify-between gap-2 text-xs">
          <span className="truncate">{s.name}</span>
          <span className="shrink-0 text-[11px] text-fg-subtle tabular-nums">{length}</span>
        </span>
        <Wave bars={s.bars} at={at ?? 0} />
      </button>
    </div>
  );
}

function Wave({ bars, at }: { bars: string; at: number }) {
  const path = [...bars]
    .map((b, i) => `M${i * 3 + 1} ${9 - Math.max(0.5, Number(b))}v${Math.max(1, Number(b) * 2)}`)
    .join("");
  const line = { fill: "none", strokeWidth: 1.5, d: path } as const;
  return (
    <span aria-hidden className="relative block h-4 w-full text-fg-subtle/60">
      <svg viewBox="0 0 168 18" preserveAspectRatio="none" className="size-full">
        <title>Waveform</title>
        <path {...line} stroke="currentColor" />
      </svg>
      <span
        className="absolute inset-0 text-fg transition-[clip-path] duration-300 ease-linear"
        style={{ clipPath: `inset(0 ${100 - at * 100}% 0 0)` }}
      >
        <svg viewBox="0 0 168 18" preserveAspectRatio="none" className="size-full">
          <title>Waveform</title>
          <path {...line} stroke="currentColor" />
        </svg>
      </span>
    </span>
  );
}
