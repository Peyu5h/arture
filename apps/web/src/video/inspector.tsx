import { Button, SegmentedControl } from "@arture/ui";
import { type Clip, clock, isVisual, keyed, type Project } from "@arture/video";
import { Trash2 } from "lucide-react";
import { type Ctx, command } from "./commands";
import { ColorRow, Field, Section } from "./controls";
import { CaptionProps } from "./inspector/caption";
import { Entrance } from "./inspector/entrance";
import { Placement } from "./inspector/placement";
import { Sound } from "./inspector/sound";
import { Timing } from "./inspector/timing";
import { TransitionProps } from "./inspector/transition";
import { Words } from "./inspector/words";
import { headIn } from "./playhead";
import type { Session } from "./session";
import { nameOf } from "./timeline/clip";
import { useSession } from "./use-session";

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
          <Trash2 size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          Delete
        </Button>
      </Section>
    );
  const asset = "asset" in clip ? cut.assets[clip.asset] : undefined;
  // what has keys gets one at the playhead instead of a new plain value
  const at = (props: Partial<Clip>) => keyed(clip, props, headIn(session, clip));
  const edit = {
    live: (props: Partial<Clip>) => session.show({ clips: new Map([[clip.id, at(props)]]) }),
    set: (label: string, props: Partial<Clip>) =>
      void session.apply(label, [{ op: "update", id: clip.id, props: at(props) }]),
  };
  return (
    <>
      <Section title={nameOf(clip, asset)}>
        <Timing session={session} clip={clip} fps={cut.project.fps} />
      </Section>
      <TransitionProps session={session} clip={clip} />
      {clip.type === "text" && <Words key={clip.id} clip={clip} {...edit} />}
      {clip.type === "caption" && <CaptionProps session={session} clip={clip} />}
      {clip.type === "text" && <Entrance session={session} clip={clip} />}
      {isVisual(clip) && (
        <Placement
          session={session}
          clip={clip}
          project={cut.project}
          source={asset?.w ? asset : undefined}
          {...edit}
        />
      )}
      {"volume" in clip && asset?.sound && <Sound session={session} clip={clip} {...edit} />}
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
