import { Button } from "@arture/ui";
import { type Clip, isFootage, isVisual, keyed } from "@arture/video";
import { type Ctx, command } from "./commands";
import { Section } from "./controls";
import { CaptionProps } from "./inspector/caption";
import { Edges, GreenScreen } from "./inspector/edges";
import { Entrance } from "./inspector/entrance";
import { LookProps } from "./inspector/look";
import { Picture } from "./inspector/picture";
import { Placement } from "./inspector/placement";
import { ProjectProps } from "./inspector/project";
import { Sound } from "./inspector/sound";
import { Timing } from "./inspector/timing";
import { TransitionProps } from "./inspector/transition";
import { Words } from "./inspector/words";
import { headIn } from "./playhead";
import { nameOf } from "./timeline/clip";
import { useSession } from "./use-session";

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
  if (clips.length > 1) return <Several ctx={ctx} count={clips.length} />;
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
      {clip.type === "text" && <Words key={clip.id} session={session} clip={clip} {...edit} />}
      {clip.type === "caption" && <CaptionProps session={session} clip={clip} />}
      {clip.type === "text" && <Entrance session={session} clip={clip} />}
      {isVisual(clip) && <Placement session={session} clip={clip} {...edit} />}
      {isFootage(clip) && (
        <>
          <Picture ctx={ctx} />
          <LookProps key={clip.id} session={session} clip={clip} {...edit} />
          <Edges clip={clip} {...edit} />
          <GreenScreen session={session} clip={clip} {...edit} />
        </>
      )}
      {"volume" in clip && asset?.sound && !("still" in clip && clip.still) && (
        <Sound ctx={ctx} clip={clip} {...edit} />
      )}
    </>
  );
}

const MANY = ["group", "ungroup", "duplicate", "delete"];
function Several({ ctx, count }: { ctx: Ctx; count: number }) {
  return (
    <Section title={`${count} clips`}>
      <p className="text-fg-muted text-xs">Drag one to move them all together.</p>
      <div className="grid grid-cols-2 gap-1">
        {MANY.map((id) => {
          const cmd = command(id);
          return (
            <Button key={id} disabled={!cmd.when?.(ctx)} onClick={() => cmd.run(ctx)}>
              {cmd.icon && <cmd.icon size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
              {cmd.label}
            </Button>
          );
        })}
      </div>
    </Section>
  );
}
