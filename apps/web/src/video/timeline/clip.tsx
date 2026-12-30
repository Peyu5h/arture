import { cn } from "@arture/ui";
import { type Asset, type Clip, captionText, clock, withGroup } from "@arture/video";
import {
  CaseSensitive,
  FileWarning,
  Image,
  Link2,
  Music,
  Shapes,
  Sparkle,
  VolumeX,
} from "lucide-react";
import { memo, useSyncExternalStore } from "react";
import { agentFocus } from "@/editor/ask/focus-store";
import { choose, typeInto } from "../choose";
import type { Session } from "../session";
import { Fades } from "./fades";
import { dragClip, dragEdge } from "./gestures";
import { Strip } from "./strip";
import type { TimelineView } from "./view";

const ic = {
  size: 12,
  strokeWidth: 1.5,
  absoluteStrokeWidth: true,
  "aria-hidden": true,
  className: "shrink-0",
} as const;

const ICONS = {
  text: CaseSensitive,
  shape: Shapes,
  audio: Music,
  video: Image,
  image: Image,
  caption: CaseSensitive,
};

export const nameOf = (c: Clip, asset: Asset | undefined) =>
  c.type === "text"
    ? c.text.split("\n")[0] || "Text"
    : c.type === "caption"
      ? captionText(c)
      : c.type === "shape"
        ? (c.name ?? (c.shape === "ellipse" ? "Ellipse" : "Shape"))
        : (c.type === "image" && c.slot) || asset?.name || "Media";

export const ClipBox = memo(function ClipBox({
  clip,
  asset,
  session,
  view,
  scale,
  height,
  from,
  to,
  selected,
  floating,
  missing,
  theme,
}: {
  clip: Clip;
  asset: Asset | undefined;
  session: Session;
  view: TimelineView;
  scale: number;
  height: number;
  from: number;
  to: number;
  selected: boolean;
  // being carried, so it is drawn over what it passes
  floating: boolean;
  missing: boolean;
  theme: string | undefined;
}) {
  const touched = useSyncExternalStore(agentFocus.subscribe, () =>
    agentFocus.get().ids.includes(clip.id),
  );
  const { fps } = session.tl.store.project;
  const left = clip.start * scale;
  const width = Math.max(2, clip.dur * scale - 1);
  if (left > to || left + width < from) return null;
  const name = nameOf(clip, asset);
  const silent = "volume" in clip && clip.volume === 0 && asset?.sound;
  const words = clip.type === "text" || clip.type === "caption" || clip.type === "shape";
  const Icon = ICONS[clip.type];
  // a row of captions is all the same kind, so only the words are worth the room
  const icon = clip.type !== "video" && clip.type !== "caption";
  const onPicture = clip.type === "video" || clip.type === "image";
  return (
    // biome-ignore lint/a11y/useSemanticElements: a button may not hold the drag handles
    <div
      role="button"
      tabIndex={0}
      data-clip={clip.id}
      data-type={clip.type}
      data-touched={touched || undefined}
      aria-pressed={selected}
      aria-label={`${name}, at ${clock(clip.start / fps)}, ${clock(clip.dur / fps)} long`}
      onPointerDown={(e) => {
        if (e.button) return;
        // a finger scrolls the timeline until the clip is chosen with a tap
        if (e.pointerType === "touch" && !selected) return;
        e.stopPropagation();
        dragClip(e, session, view, clip.id);
      }}
      onClick={() => {
        if (!session.tl.selected.includes(clip.id) && !session.gesture) choose(session, clip.id);
      }}
      onContextMenu={() => {
        if (!session.tl.selected.includes(clip.id))
          session.tl.select(withGroup(session.tl.store, [clip.id]));
      }}
      onDoubleClick={() => words && typeInto(session, clip.id)}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (selected && words) typeInto(session, clip.id);
        else choose(session, clip.id);
      }}
      className={cn(
        "group absolute top-0 cursor-default overflow-hidden rounded-[5px] border border-border-strong bg-surface-active outline-none focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1",
        selected && "touch-none border-selection ring-1 ring-selection",
        floating && "z-10 opacity-85",
        // what the agent is working on
        touched && "outline-1 outline-selection outline-offset-1 outline-dashed",
      )}
      style={{ left, width, height }}
    >
      {asset && !missing && (
        <Strip
          session={session}
          clip={clip}
          asset={asset}
          width={width - 2}
          height={height - 2}
          scale={scale}
          from={from - left}
          to={to - left}
          theme={theme}
        />
      )}
      {width > (clip.type === "caption" ? 20 : 48) && (
        <span
          className={cn(
            "pointer-events-none absolute left-2.5 flex max-w-[calc(100%-20px)] items-center gap-1 rounded-[3px] px-1 text-[11px] leading-4",
            onPicture ? "top-0.5 bg-black/55 text-white" : "top-0.5 text-fg",
            clip.type === "audio" && "left-1.5 max-w-[calc(100%-12px)]",
            words && "inset-y-0 top-0",
            clip.type === "caption" && "left-1 max-w-[calc(100%-8px)]",
          )}
        >
          {missing ? <FileWarning {...ic} /> : icon && <Icon {...ic} />}
          {silent && <VolumeX {...ic} />}
          {clip.group && <Link2 {...ic} />}
          {"effects" in clip && clip.effects && <Sparkle {...ic} data-effects />}
          <span className="truncate">{name}</span>
        </span>
      )}
      {clip.type !== "caption" && (
        <Fades
          session={session}
          view={view}
          clip={clip}
          scale={scale}
          selected={selected}
          room={width > 40}
        />
      )}
      {(["start", "end"] as const).map((edge) => (
        <span
          key={edge}
          aria-hidden
          data-edge={edge}
          onPointerDown={(e) => {
            if (e.button || (e.pointerType === "touch" && !selected)) return;
            e.stopPropagation();
            dragEdge(e, session, view, clip.id, edge);
          }}
          className={cn(
            "absolute inset-y-0 grid w-2 cursor-ew-resize place-items-center opacity-0 transition-opacity duration-(--duration-fast) before:h-3 before:w-0.5 before:rounded-full before:bg-white group-hover:opacity-100",
            edge === "start" ? "left-0" : "right-0",
            selected ? "bg-selection opacity-100" : "bg-black/45",
            width < 24 && "w-1 before:hidden",
          )}
        />
      ))}
    </div>
  );
});
