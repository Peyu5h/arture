import { cn, Popover, PopoverContent, PopoverTrigger, Tooltip } from "@arture/ui";
import {
  type Clip,
  type ClipOf,
  HEARD_UP_TO,
  isFootage,
  keyed,
  type VisualClip,
} from "@arture/video";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Crop,
  Gauge,
  type LucideIcon,
  Minus,
  PencilLine,
  Plus,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { FontPicker } from "@/editor/font-picker";
import type { Box } from "@/editor/geometry";
import { iconBtn } from "@/editor/toolbar";
import { cropInto, typeInto } from "../choose";
import { ColorRow, Slider } from "../controls";
import { headIn } from "../playhead";
import type { Session } from "../session";
import { setSpeed } from "../speed";
import { valueNow } from "./geometry";
import type { Area } from "./handles";
import { pinned } from "./words";

const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const btn = cn(iconBtn, "size-7 shrink-0");
const GAP = 10;
// where the round handle hangs under a box
const HANDLE = 38;

// the few settings people change most, right beside what they belong to
export function Bar({
  session,
  clip,
  box,
  area,
  onMore,
}: {
  session: Session;
  clip: VisualClip;
  box: Box;
  area: Area;
  onMore: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const { offsetWidth: w, offsetHeight: h } = el;
    const x = Math.min(area.right - w - 8, Math.max(area.left + 8, box.x + box.w / 2 - w / 2));
    const above = box.y - h - GAP;
    const below = box.y + box.h + HANDLE;
    const fits = above > area.top + 4 ? above : below + h < area.bottom - 4 ? below : area.top + 8;
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(fits)}px)`;
  });
  const set = (label: string, props: Partial<Clip>) =>
    void session.apply(label, [
      { op: "update", id: clip.id, props: keyed(clip, props, headIn(session, clip)) },
    ]);
  const live = (props: Partial<Clip>) =>
    session.show({ clips: new Map([[clip.id, keyed(clip, props, headIn(session, clip))]]) });
  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label="Quick settings"
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      className="pointer-events-auto absolute top-0 left-0 z-20 flex w-max touch-manipulation items-center gap-0.5 rounded-md border border-border bg-surface-raised p-0.5 text-fg"
    >
      {clip.type === "text" && <TextTools session={session} clip={clip} set={set} live={live} />}
      {clip.type === "video" && !clip.still && (
        <FootageTools session={session} clip={clip} set={set} live={live} />
      )}
      {isFootage(clip) && (
        <Tool Icon={Crop} label="Crop" onClick={() => cropInto(session, clip.id)} />
      )}
      <Tool Icon={SlidersHorizontal} label="All settings" onClick={onMore} className="lg:hidden" />
    </div>
  );
}

type Tools<T extends Clip["type"]> = {
  session: Session;
  clip: ClipOf<T>;
  set: (label: string, props: Partial<Clip>) => void;
  live: (props: Partial<Clip>) => void;
};

const Tool = ({
  Icon,
  label,
  onClick,
  on,
  className,
}: {
  Icon: LucideIcon;
  label: string;
  onClick: () => void;
  on?: boolean;
  className?: string;
}) => (
  <Tooltip label={label} side="top">
    <button
      type="button"
      aria-label={label}
      {...(on !== undefined && { "aria-pressed": on })}
      onClick={onClick}
      className={cn(btn, on && "bg-surface-active", className)}
    >
      <Icon {...ic} />
    </button>
  </Tooltip>
);

const ALIGN = {
  left: { Icon: AlignLeft, next: "center", label: "Aligned left" },
  center: { Icon: AlignCenter, next: "right", label: "Centred" },
  right: { Icon: AlignRight, next: "left", label: "Aligned right" },
} as const;

function TextTools({ session, clip, set, live }: Tools<"text">) {
  const scale = valueNow(session, clip, "scale");
  // what is read off the picture: the letters as large as they are drawn
  const size = Math.round(clip.size * scale);
  const resize = (to: number) =>
    set("Text size", pinned(session, clip, { size: Math.max(4, Math.min(2000, to / scale)) }));
  const step = Math.max(1, Math.round(size * 0.08));
  const { Icon, next, label } = ALIGN[clip.align];
  return (
    <>
      <Tool
        Icon={PencilLine}
        label="Edit the text"
        onClick={() => typeInto(session, clip.id)}
        className="pointer-fine:hidden"
      />
      <div className="[&>button]:sm:w-28">
        <FontPicker
          value={clip.font}
          onPick={(f) => set("Font", pinned(session, clip, { font: f.family, weight: f.weight }))}
        />
      </div>
      <Tool Icon={Minus} label="Smaller" onClick={() => resize(size - step)} />
      <span className="w-7 text-center text-xs tabular-nums">{size}</span>
      <Tool Icon={Plus} label="Larger" onClick={() => resize(size + step)} />
      <ColorRow
        bare
        label="Text colour"
        value={clip.color}
        onLive={(color) => live({ color })}
        onCommit={(color) => set("Colour", { color })}
      />
      <Tool
        Icon={Bold}
        label="Bold"
        on={clip.weight >= 600}
        onClick={() =>
          set("Bold", pinned(session, clip, { weight: clip.weight >= 600 ? 400 : 700 }))
        }
      />
      <Tool Icon={Icon} label={label} onClick={() => set("Align", { align: next })} />
    </>
  );
}

const SPEEDS = [0.5, 1, 1.5, 2, 4];

function FootageTools({ session, clip, set, live }: Tools<"video">) {
  const volume = Math.round(valueNow(session, clip, "volume") * 100);
  const sound = session.tl.store.asset(clip.asset)?.sound && clip.speed <= HEARD_UP_TO;
  return (
    <>
      {sound && (
        <Panel
          label={`Volume, ${volume}%`}
          face={volume ? <Volume2 {...ic} /> : <VolumeX {...ic} />}
        >
          <Slider
            label="Volume"
            value={volume}
            max={200}
            unit="%"
            onLive={(v) => live({ volume: v / 100 })}
            onCommit={(v) => set("Volume", { volume: v / 100 })}
          />
        </Panel>
      )}
      <Panel
        label={`Speed, ${clip.speed}×`}
        face={
          <>
            <Gauge {...ic} />
            {clip.speed !== 1 && <span className="tabular-nums">{clip.speed}×</span>}
          </>
        }
      >
        <div className="flex gap-0.5 p-0.5">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={clip.speed === s}
              onClick={() => setSpeed(session, clip, s)}
              className={cn(btn, "w-10 text-xs", clip.speed === s && "bg-surface-active")}
            >
              {s}×
            </button>
          ))}
        </div>
      </Panel>
    </>
  );
}

const Panel = ({
  label,
  face,
  children,
}: {
  label: string;
  face: ReactNode;
  children: ReactNode;
}) => (
  <Popover>
    <PopoverTrigger
      aria-label={label}
      title={label}
      className={cn(
        btn,
        "flex w-auto min-w-7 items-center justify-center gap-1 px-1.5 text-xs data-[state=open]:bg-surface-active",
      )}
    >
      {face}
    </PopoverTrigger>
    <PopoverContent side="top" className="min-w-56 p-1">
      {children}
    </PopoverContent>
  </Popover>
);
