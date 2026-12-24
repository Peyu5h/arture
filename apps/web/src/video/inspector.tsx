import { Button, cn, NumberField, SegmentedControl } from "@arture/ui";
import {
  type Clip,
  type ClipOf,
  clock,
  isVisual,
  type Project,
  type VisualClip,
} from "@arture/video";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Clock,
  MoveHorizontal,
  Scaling,
  Trash2,
} from "lucide-react";
import type { ReactNode } from "react";
import { FontPicker } from "@/editor/font-picker";
import { iconBtn } from "@/editor/toolbar";
import { type Ctx, command } from "./commands";
import { ColorRow, Field, Section, Slider } from "./controls";
import { TransitionProps } from "./inspector/transition";
import type { Session } from "./session";
import { nameOf } from "./timeline/clip";
import { useSession } from "./use-session";

export const TEXT_ID = "video-text";
const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

const SHAPES = [
  { value: "16:9", w: 1920, h: 1080 },
  { value: "9:16", w: 1080, h: 1920 },
  { value: "1:1", w: 1080, h: 1080 },
  { value: "4:5", w: 1080, h: 1350 },
];

export function Inspector({ ctx }: { ctx: Ctx }) {
  const { session } = ctx;
  useSession(session);
  const { store } = session.tl;
  const cut = session.cut();
  const clips = session.tl.selected.flatMap(
    (id) => cut.tracks.flatMap((t) => t.clips).find((c) => c.id === id) ?? [],
  );
  const clip = clips[0];
  if (!clip) return <ProjectProps session={session} project={cut.project} end={store.end} />;
  if (clips.length > 1)
    return (
      <Section title={`${clips.length} clips`}>
        <p className="text-fg-muted text-xs">Drag one to move them all together.</p>
        <Button className="w-full" onClick={() => command("delete").run(ctx)}>
          <Trash2 {...ic} />
          Delete
        </Button>
      </Section>
    );
  const asset = "asset" in clip ? cut.assets[clip.asset] : undefined;
  const live = (props: Partial<Clip>) => session.show({ clips: new Map([[clip.id, props]]) });
  const set = (label: string, props: Partial<Clip>) =>
    session.apply(label, [{ op: "update", id: clip.id, props }]);
  return (
    <>
      <Section title={nameOf(clip, asset)}>
        <Timing session={session} clip={clip} fps={cut.project.fps} />
      </Section>
      <TransitionProps session={session} clip={clip} />
      {clip.type === "text" && <Words key={clip.id} clip={clip} live={live} set={set} />}
      {isVisual(clip) && (
        <Placement
          clip={clip}
          project={cut.project}
          source={asset?.w ? asset : undefined}
          live={live}
          set={set}
        />
      )}
      {"volume" in clip && asset?.sound && (
        <Section title="Sound">
          <Slider
            label="Volume"
            value={Math.round(clip.volume * 100)}
            max={200}
            unit="%"
            onLive={(v) => live({ volume: v / 100 })}
            onCommit={(v) => set("Volume", { volume: v / 100 })}
          />
        </Section>
      )}
    </>
  );
}

function ProjectProps({
  session,
  project: p,
  end,
}: {
  session: Session;
  project: Project;
  end: number;
}) {
  const shape = SHAPES.find((s) => Math.abs(s.w / s.h - p.w / p.h) < 0.01);
  const set = (label: string, props: Partial<Project>) =>
    session.apply(label, [{ op: "project", props }]);
  return (
    <Section title="Project">
      <Field label="Shape">
        <SegmentedControl
          label="Shape"
          items={SHAPES.map((s) => ({ value: s.value, label: s.value }))}
          value={shape?.value}
          onChange={(v) => {
            const s = SHAPES.find((x) => x.value === v)!;
            set("Shape", { w: s.w, h: s.h });
          }}
          className="w-full [&>*]:flex-1"
        />
      </Field>
      <Field label="Background">
        <ColorRow
          label="Background"
          value={p.background}
          onLive={(background) => session.show({ project: { background } })}
          onCommit={(background) => set("Background", { background })}
        />
      </Field>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 pt-1 text-xs [&_dd]:text-right [&_dd]:tabular-nums [&_dt]:text-fg-muted">
        <dt>Size</dt>
        <dd>
          {p.w} × {p.h}
        </dd>
        <dt>Frame rate</dt>
        <dd>{p.fps} fps</dd>
        <dt>Length</dt>
        <dd>{clock(end / p.fps)}</dd>
      </dl>
    </Section>
  );
}

// a ramp up, or down for the way out
const Ramp = ({ down }: { down?: boolean }) => (
  <svg viewBox="0 0 12 12" aria-hidden className={cn("size-3", down && "-scale-x-100")}>
    <path d="M1.5 10.5 10.5 2v8.5z" fill="none" stroke="currentColor" strokeLinejoin="round" />
  </svg>
);

function Timing({ session, clip, fps }: { session: Session; clip: Clip; fps: number }) {
  const frames = (s: number) => Math.max(0, Math.round(s * fps));
  return (
    <div className="grid grid-cols-2 gap-1">
      <div title="Starts at, in seconds">
        <NumberField
          label="Starts at, in seconds"
          glyph={<MoveHorizontal {...ic} size={12} />}
          value={clip.start / fps}
          step={0.1}
          min={0}
          onCommit={(s) => session.apply("Move", [{ op: "move", id: clip.id, start: frames(s) }])}
        />
      </div>
      <div title="Length, in seconds">
        <NumberField
          label="Length, in seconds"
          glyph={<Clock {...ic} size={12} />}
          value={clip.dur / fps}
          step={0.1}
          min={1 / fps}
          onCommit={(s) =>
            session.apply("Trim", [
              { op: "trim", id: clip.id, edge: "end", to: clip.start + frames(s) },
            ])
          }
        />
      </div>
      {(["fadeIn", "fadeOut"] as const).map((side) => {
        const label = `${side === "fadeIn" ? "Fade in" : "Fade out"}, in seconds`;
        return (
          <div key={side} title={label}>
            <NumberField
              label={label}
              glyph={<Ramp down={side === "fadeOut"} />}
              value={Math.min(clip[side], clip.dur) / fps}
              step={0.1}
              min={0}
              max={(clip.dur - (side === "fadeIn" ? clip.fadeOut : clip.fadeIn)) / fps}
              onCommit={(s) =>
                session.apply("Fade", [{ op: "update", id: clip.id, props: { [side]: frames(s) } }])
              }
            />
          </div>
        );
      })}
    </div>
  );
}

type Edit = {
  live: (p: Partial<Clip>) => void;
  set: (label: string, p: Partial<Clip>) => void;
};

function Placement({
  clip,
  project,
  source,
  live,
  set,
}: Edit & { clip: VisualClip; project: Project; source: { w: number; h: number } | undefined }) {
  const wide = source ? source.w / source.h / (project.w / project.h) : 1;
  const fill = Math.round(Math.max(wide, 1 / wide) * 1000) / 1000;
  return (
    <Section title="Position">
      <div className="grid grid-cols-2 gap-1">
        <NumberField label="X" value={clip.x} onCommit={(x) => set("Move", { x })} />
        <NumberField label="Y" value={clip.y} onCommit={(y) => set("Move", { y })} />
        <div title="Size, in percent">
          <NumberField
            label="Size, in percent"
            glyph={<Scaling {...ic} size={12} />}
            value={clip.scale * 100}
            min={2}
            max={2000}
            onCommit={(s) => set("Resize", { scale: s / 100 })}
          />
        </div>
      </div>
      {source && (
        <div className="grid grid-cols-2 gap-1">
          <Button onClick={() => set("Fit", { x: 0, y: 0, scale: 1 })}>Fit</Button>
          <Button onClick={() => set("Fill", { x: 0, y: 0, scale: fill })}>Fill</Button>
        </div>
      )}
      <Slider
        label="Opacity"
        value={Math.round(clip.opacity * 100)}
        max={100}
        unit="%"
        onLive={(v) => live({ opacity: v / 100 })}
        onCommit={(v) => set("Opacity", { opacity: v / 100 })}
      />
    </Section>
  );
}

function Words({ clip, live, set }: Edit & { clip: ClipOf<"text"> }) {
  const flag = (on: boolean): string => cn(iconBtn, "size-7", on && "bg-surface-active");
  const aligns: { value: ClipOf<"text">["align"]; label: string; icon: ReactNode }[] = [
    { value: "left", label: "Align left", icon: <AlignLeft {...ic} /> },
    { value: "center", label: "Align centre", icon: <AlignCenter {...ic} /> },
    { value: "right", label: "Align right", icon: <AlignRight {...ic} /> },
  ];
  return (
    <Section title="Text">
      <textarea
        id={TEXT_ID}
        aria-label="Text content"
        value={clip.text}
        maxLength={2000}
        onChange={(e) => live({ text: e.target.value })}
        onBlur={(e) => set("Edit text", { text: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.blur();
        }}
        className="min-h-16 w-full resize-y rounded-sm border border-border-strong bg-surface px-2 py-1.5 text-xs outline-none hover:border-border-control focus:border-ring"
      />
      <div className="flex items-center gap-1 [&>button:first-child]:w-full [&>button:first-child]:flex-1">
        <FontPicker
          value={clip.font}
          onPick={(f) => set("Font", { font: f.family, weight: f.weight })}
        />
        <button
          type="button"
          aria-label="Bold"
          aria-pressed={clip.weight >= 600}
          onClick={() => set("Bold", { weight: clip.weight >= 600 ? 400 : 700 })}
          className={flag(clip.weight >= 600)}
        >
          <Bold {...ic} />
        </button>
      </div>
      <div className="flex items-center justify-between gap-1">
        <NumberField
          label="Text size"
          glyph="A"
          value={clip.size}
          min={4}
          max={2000}
          className="w-20"
          onCommit={(size) => set("Text size", { size })}
        />
        <SegmentedControl
          label="Alignment"
          items={aligns}
          value={clip.align}
          onChange={(align) => set("Align", { align })}
        />
      </div>
      <ColorRow
        label="Colour"
        value={clip.color}
        onLive={(color) => live({ color })}
        onCommit={(color) => set("Colour", { color })}
      />
      <label className="flex h-7 items-center gap-2 px-2 text-xs">
        <input
          type="checkbox"
          checked={!!clip.background}
          onChange={(e) =>
            // null removes it, undefined would be dropped on the way
            set("Text box", { background: e.target.checked ? "#000000b3" : (null as never) })
          }
          className="size-3.5 accent-(--brand)"
        />
        Box behind the words
      </label>
    </Section>
  );
}
